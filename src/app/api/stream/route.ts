import { getSessionUser } from "@/lib/auth";
import { subscribe } from "@/lib/bus";
import { getTicket } from "@/lib/tickets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const channel = new URL(request.url).searchParams.get("channel") ?? "inbox";

  if (user.role === "CUSTOMER") {
    if (!channel.startsWith("ticket:")) {
      return new Response("Forbidden", { status: 403 });
    }
    const ticket = getTicket(channel.slice("ticket:".length));
    if (!ticket || ticket.customerId !== user.id) {
      return new Response("Forbidden", { status: 403 });
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let open = true;

      const write = (chunk: string) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          open = false;
        }
      };

      write("retry: 3000\n\n");
      write(`event: ready\ndata: ${JSON.stringify({ channel })}\n\n`);

      const unsubscribe = subscribe((event) => {
        if (event.channel !== channel) return;
        write(`data: ${JSON.stringify(event)}\n\n`);
      });

      const heartbeat = setInterval(() => write(": keep-alive\n\n"), 20_000);

      const close = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed by the client.
        }
      };

      request.signal.addEventListener("abort", close);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
