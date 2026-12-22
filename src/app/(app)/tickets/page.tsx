import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listAgents, listTickets, type TicketSort } from "@/lib/tickets";
import { PageHeader, btnPrimary } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { Live } from "@/components/live";
import { TicketTable } from "@/components/ticket-table";
import { TicketToolbar } from "@/components/ticket-toolbar";
import type { Priority, Status } from "@/lib/types";

const VALID_STATUSES: Status[] = ["OPEN", "PENDING", "CLOSED"];
const VALID_PRIORITIES: Priority[] = ["LOW", "NORMAL", "HIGH"];
const VALID_SORTS: TicketSort[] = ["updated", "newest", "priority"];

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    agent?: string;
    q?: string;
    unanswered?: string;
    sort?: string;
  }>;
}) {
  const user = await requireUser();
  const isAgent = user.role === "AGENT";
  const params = await searchParams;

  const status: Status | "ALL" = VALID_STATUSES.includes(params.status as Status)
    ? (params.status as Status)
    : "ALL";
  const priority: Priority | "ALL" = VALID_PRIORITIES.includes(params.priority as Priority)
    ? (params.priority as Priority)
    : "ALL";
  const agent = isAgent ? params.agent || "ALL" : "ALL";
  const q = params.q ?? "";
  const unanswered = isAgent && params.unanswered === "1";
  const sort: TicketSort = VALID_SORTS.includes(params.sort as TicketSort)
    ? (params.sort as TicketSort)
    : "updated";

  const baseTickets = listTickets(isAgent ? {} : { customerId: user.id });
  const agents = isAgent ? listAgents() : [];

  const counts = {
    ALL: baseTickets.length,
    OPEN: baseTickets.filter((ticket) => ticket.status === "OPEN").length,
    PENDING: baseTickets.filter((ticket) => ticket.status === "PENDING").length,
    CLOSED: baseTickets.filter((ticket) => ticket.status === "CLOSED").length,
  };

  const tickets = listTickets({
    customerId: isAgent ? undefined : user.id,
    status: status === "ALL" ? undefined : status,
    priority: priority === "ALL" ? undefined : priority,
    agentId: agent === "ALL" ? undefined : agent,
    awaitingFirstReply: unanswered,
    query: q,
    sort,
  });

  return (
    <div>
      <PageHeader
        title={isAgent ? "All consultations" : "Your consultations"}
        subtitle={
          <>
            <span className="tnum">{counts.ALL}</span> total
            <span className="mx-1.5 text-line-strong">·</span>
            <span className="tnum">{counts.OPEN}</span> open
            <span className="mx-1.5 text-line-strong">·</span>
            <span className="tnum">{counts.CLOSED}</span> closed
          </>
        }
        actions={
          isAgent ? (
            <>
              <Live channel="inbox" />
              <Link href="/inbox" className={btnPrimary}>
                Go to clinic desk
              </Link>
            </>
          ) : (
            <Link href="/tickets/new" className={btnPrimary}>
              <IconPlus size={14} />
              New consultation
            </Link>
          )
        }
      />

      <TicketToolbar
        basePath="/tickets"
        mode={isAgent ? "agent" : "customer"}
        currentUserId={user.id}
        agents={agents}
        counts={counts}
        filters={{ status, priority, agent, q, unanswered, sort }}
      />

      <div className="mt-3">
        <TicketTable tickets={tickets} mode={isAgent ? "agent" : "customer"} />
      </div>
    </div>
  );
}
