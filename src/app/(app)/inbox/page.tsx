import Link from "next/link";
import { requireAgent } from "@/lib/auth";
import {
  getAgentLoads,
  getDeskStats,
  listAgents,
  listTickets,
  type TicketSort,
} from "@/lib/tickets";
import { duration } from "@/lib/format";
import { Avatar, Card, PageHeader, btnSecondary } from "@/components/ui";
import { IconAlert, IconChart, IconClock, IconInbox, IconPlus } from "@/components/icons";
import { Live } from "@/components/live";
import { ResponseChart } from "@/components/response-chart";
import { TicketTable } from "@/components/ticket-table";
import { TicketToolbar } from "@/components/ticket-toolbar";
import type { Priority, Status } from "@/lib/types";

const VALID_STATUSES: Status[] = ["OPEN", "PENDING", "CLOSED"];
const VALID_PRIORITIES: Priority[] = ["LOW", "NORMAL", "HIGH"];
const VALID_SORTS: TicketSort[] = ["updated", "newest", "priority"];

export default async function InboxPage({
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
  const user = await requireAgent();
  const params = await searchParams;

  const status: Status | "ALL" = VALID_STATUSES.includes(params.status as Status)
    ? (params.status as Status)
    : "ALL";
  const priority: Priority | "ALL" = VALID_PRIORITIES.includes(params.priority as Priority)
    ? (params.priority as Priority)
    : "ALL";
  const agent = params.agent || "ALL";
  const q = params.q ?? "";
  const unanswered = params.unanswered === "1";
  const sort: TicketSort = VALID_SORTS.includes(params.sort as TicketSort)
    ? (params.sort as TicketSort)
    : "updated";

  const all = listTickets();
  const stats = getDeskStats();
  const agents = listAgents();
  const loads = getAgentLoads();
  const maxLoad = Math.max(...loads.map((l) => l.activeCount), 1);

  const counts = {
    ALL: all.length,
    OPEN: all.filter((ticket) => ticket.status === "OPEN").length,
    PENDING: all.filter((ticket) => ticket.status === "PENDING").length,
    CLOSED: all.filter((ticket) => ticket.status === "CLOSED").length,
  };

  const tickets = listTickets({
    status: status === "ALL" ? undefined : status,
    priority: priority === "ALL" ? undefined : priority,
    agentId: agent === "ALL" ? undefined : agent,
    awaitingFirstReply: unanswered,
    query: q,
    sort,
  });

  const metrics = [
    {
      label: "Open",
      value: stats.open,
      hint: "Needs a doctor to review",
      icon: <IconInbox size={13} />,
      tone: "text-ink",
      href: "/inbox?status=OPEN",
    },
    {
      label: "Pending",
      value: stats.pending,
      hint: "Awaiting patient follow-up",
      icon: <IconClock size={13} />,
      tone: "text-ink",
      href: "/inbox?status=PENDING",
    },
    {
      label: "No first reply",
      value: stats.awaitingFirstReply,
      hint: "Cases without doctor advice",
      icon: <IconAlert size={13} />,
      tone: stats.awaitingFirstReply > 0 ? "text-amber-700" : "text-ink",
      href: "/inbox?unanswered=1",
    },
    {
      label: "Avg first reply",
      value: duration(stats.avgFirstReplyMinutes),
      hint: "Over the last seven days",
      icon: <IconChart size={13} />,
      tone: "text-ink",
      href: "/inbox",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Consultations"
        subtitle={
          <>
            <span className="tnum">{stats.open}</span> open
            <span className="mx-1.5 text-line-strong">·</span>
            <span className="tnum">{stats.pending}</span> pending
            <span className="mx-1.5 text-line-strong">·</span>
            <span className="tnum">{stats.closedLast7}</span> closed in the last 7 days
          </>
        }
        actions={
          <>
            <Live channel="inbox" />
            <Link href="/tickets/new" className={`${btnSecondary} h-8 px-2.5 text-[12px]`}>
              <IconPlus size={13} />
              New case
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Link key={metric.label} href={metric.href} className="group block">
            <Card className="p-3.5 transition-colors group-hover:border-line-strong">
              <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-faint">
                {metric.icon}
                {metric.label}
              </div>
              <div
                className={`mt-2 text-[24px] font-semibold leading-7 tracking-[-0.02em] tnum ${metric.tone}`}
              >
                {metric.value}
              </div>
              <div className="mt-0.5 text-[11.5px] leading-4 text-faint">{metric.hint}</div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="p-4 md:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-medium text-ink">First reply time</h2>
              <p className="mt-0.5 text-[11.5px] text-faint">
                Daily average over the last seven days
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-faint">
              <span className="size-1.5 rounded-full bg-accent" />
              Today
            </span>
          </div>
          <div className="mt-4">
            <ResponseChart series={stats.series} />
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-4 md:p-5">
          <div>
            <h2 className="text-[13px] font-medium text-ink">Doctor workload</h2>
            <p className="mt-0.5 text-[11.5px] text-faint">
              Active cases (new consultations route to the lightest load)
            </p>
            <div className="mt-4 space-y-3.5">
              {loads.map((load) => {
                const pct = Math.round((load.activeCount / maxLoad) * 100);
                return (
                  <Link
                    key={load.id}
                    href={`/inbox?agent=${load.id}`}
                    className="group -mx-1.5 block rounded-md p-1.5 transition-colors hover:bg-[#fafafa]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <Avatar initials={load.initials} color={load.color} size={22} />
                        <span className="truncate text-[12.5px] font-medium text-ink">
                          {load.name}
                          {load.id === user.id ? (
                            <span className="ml-1 text-[11px] font-normal text-faint">(you)</span>
                          ) : null}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11.5px] text-muted tnum">
                        {load.activeCount} active
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f3]">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${Math.max(pct, load.activeCount > 0 ? 8 : 0)}%` }}
                      />
                    </div>
                    <div className="mt-1 flex gap-2 text-[10.5px] text-faint tnum">
                      <span>{load.openCount} open</span>
                      <span>·</span>
                      <span>{load.pendingCount} pending</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
          <p className="mt-4 border-t border-line pt-2.5 text-[11px] text-faint">
            Click an agent to filter the table below.
          </p>
        </Card>
      </div>

      <div className="mt-6">
        <TicketToolbar
          basePath="/inbox"
          mode="agent"
          currentUserId={user.id}
          agents={agents}
          counts={counts}
          filters={{ status, priority, agent, q, unanswered, sort }}
        />
      </div>

      <div className="mt-3">
        <TicketTable tickets={tickets} mode="agent" />
      </div>
    </div>
  );
}
