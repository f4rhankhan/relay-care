"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type State = "connecting" | "live" | "offline";

/**
 * Keeps a screen current by listening to the server-sent event stream.
 * Any event on the channel refreshes the route data.
 */
export function Live({ channel, label = "Live" }: { channel: string; label?: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>("connecting");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const source = new EventSource(`/api/stream?channel=${encodeURIComponent(channel)}`);

    const refresh = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => router.refresh(), 250);
    };

    source.onopen = () => setState("live");
    source.onerror = () => setState("offline");
    source.onmessage = () => {
      setState("live");
      refresh();
    };

    return () => {
      if (timer.current) clearTimeout(timer.current);
      source.close();
    };
  }, [channel, router]);

  const tone =
    state === "live" ? "bg-emerald-500" : state === "connecting" ? "bg-amber-400" : "bg-[#a1a1aa]";
  const text = state === "live" ? label : state === "connecting" ? "Connecting" : "Reconnecting";

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2 py-[3px] text-[11px] font-medium text-muted"
      title="This page updates by itself when data changes."
    >
      <span className={`size-1.5 rounded-full ${tone} ${state === "live" ? "animate-pulse" : ""}`} />
      {text}
    </span>
  );
}
