import Link from "next/link";
import type { Ticket } from "@/lib/types";
import { clockTime, relativeTime, ticketRef } from "@/lib/format";
import { Avatar, Card, EmptyState, PriorityBadge, StatusPill } from "@/components/ui";
import { IconCalendar, IconClock, IconInbox } from "@/components/icons";

const headCell =
  "px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.05em] text-faint";

function WaitingTag() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-amber-700">
      <IconClock size={11} />
      No reply yet
    </span>
  );
}

export function TicketTable({
  tickets,
  mode,
}: {
  tickets: Ticket[];
  mode: "agent" | "customer";
}) {
  if (tickets.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<IconInbox size={16} />}
          title="No consultations yet"
          description="Consultation cases matching this view appear here. New patient symptoms arrive automatically."
        />
      </Card>
    );
  }

  return (
    <>
      {/* Small screens: one card per ticket. */}
      <div className="space-y-2 md:hidden">
        {tickets.map((ticket) => {
          const waiting = mode === "agent" && !ticket.firstResponseAt && ticket.status !== "CLOSED";
          return (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className="block rounded-[10px] border border-line bg-surface p-3.5 transition-colors active:bg-[#fafafa]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-faint tnum">{ticketRef(ticket.ref)}</span>
                <StatusPill status={ticket.status} />
              </div>
              <p className="mt-1.5 text-[13.5px] font-medium leading-5 text-ink">{ticket.subject}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-faint">
                <span className="inline-flex items-center gap-1.5">
                  <Avatar
                    initials={
                      mode === "agent" ? ticket.customerInitials : (ticket.agentInitials ?? "?")
                    }
                    color={mode === "agent" ? ticket.customerColor : (ticket.agentColor ?? "#a1a1aa")}
                    size={16}
                  />
                  <span className="text-muted">
                    {mode === "agent" ? ticket.customerName : (ticket.agentName ?? "Unassigned")}
                  </span>
                </span>
                <span className="text-line-strong">·</span>
                <PriorityBadge priority={ticket.priority} />
                <span className="text-line-strong">·</span>
                <span className="tnum">{relativeTime(ticket.updatedAt)}</span>
                {waiting ? <WaitingTag /> : null}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Medium screens and up: a dense table. */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] table-fixed border-collapse">
            <colgroup>
              <col />
              {mode === "agent" ? <col className="w-[178px]" /> : null}
              <col className="w-[92px]" />
              <col className="w-[152px]" />
              <col className="w-[96px]" />
              <col className="w-[100px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-line bg-[#fbfbfc]">
                <th className={headCell}>Consultation</th>
                {mode === "agent" ? <th className={headCell}>Patient</th> : null}
                <th className={headCell}>Urgency</th>
                <th className={headCell}>{mode === "agent" ? "Doctor" : "Consultant"}</th>
                <th className={headCell}>Updated</th>
                <th className={headCell}>Status</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => {
                const waiting =
                  mode === "agent" && !ticket.firstResponseAt && ticket.status !== "CLOSED";
                return (
                  <tr
                    key={ticket.id}
                    className="relative border-b border-line last:border-b-0 hover:bg-[#fafafa]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-baseline gap-2">
                        <span className="shrink-0 font-mono text-[11px] text-faint tnum">
                          {ticketRef(ticket.ref)}
                        </span>
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="min-w-0 truncate text-[13px] font-medium text-ink after:absolute after:inset-0 after:content-['']"
                        >
                          {ticket.subject}
                        </Link>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-faint">
                        {ticket.condition ? (
                          <span className="rounded border border-line bg-[#fafafa] px-1.5 py-[1px] text-[10.5px] font-medium text-ink">
                            {ticket.condition}
                          </span>
                        ) : null}
                        <span>
                          <span className="tnum">{ticket.messageCount}</span>{" "}
                          {ticket.messageCount === 1 ? "message" : "messages"}
                        </span>
                        {ticket.nextAppointmentAt ? (
                          <span className="inline-flex items-center gap-1 font-medium text-accent tnum">
                            <IconCalendar size={11} />
                            Meet {clockTime(ticket.nextAppointmentAt)}
                          </span>
                        ) : null}
                        {waiting ? <WaitingTag /> : null}
                      </div>
                    </td>

                    {mode === "agent" ? (
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar
                            initials={ticket.customerInitials}
                            color={ticket.customerColor}
                            size={22}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] text-ink">
                              {ticket.customerName}
                            </div>
                            <div className="truncate text-[11px] text-faint">
                              {ticket.customerCompany}
                            </div>
                          </div>
                        </div>
                      </td>
                    ) : null}

                    <td className="px-4 py-3">
                      <PriorityBadge priority={ticket.priority} />
                    </td>

                    <td className="px-4 py-3">
                      {ticket.agentName ? (
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar
                            initials={ticket.agentInitials ?? "?"}
                            color={ticket.agentColor ?? "#a1a1aa"}
                            size={22}
                          />
                          <span className="truncate text-[12.5px] text-ink">{ticket.agentName}</span>
                        </div>
                      ) : (
                        <span className="text-[12px] text-faint">Unassigned</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span className="text-[12px] text-muted tnum">
                        {relativeTime(ticket.updatedAt)}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <StatusPill status={ticket.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
