import Link from "next/link";
import { notFound } from "next/navigation";
import { appointmentStatusAction, claimAction, statusAction } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import {
  allowedTransitions,
  getEvents,
  getMessages,
  getTicket,
  getTicketAppointment,
  listAgents,
} from "@/lib/tickets";
import {
  absoluteTime,
  appointmentWindow,
  clockTime,
  duration,
  fullDate,
  relativeTime,
  ticketRef,
} from "@/lib/format";
import type { Status, TicketEvent } from "@/lib/types";
import {
  Avatar,
  Card,
  DetailRow,
  PriorityBadge,
  StatusPill,
  btnGhost,
  btnPrimary,
  btnSecondary,
} from "@/components/ui";
import { IconArrowLeft, IconCalendar, IconClock, IconLock, IconVideo } from "@/components/icons";
import { Live } from "@/components/live";
import { Composer } from "@/components/composer";
import { AssigneeSelect, PrioritySelect } from "@/components/ticket-controls";
import { AdviceCard } from "@/components/advice-card";
import { ScheduleForm } from "@/components/schedule-form";

function transitionLabel(from: Status, to: Status): string {
  if (to === "CLOSED") return "Close consultation";
  if (from === "CLOSED") return "Reopen consultation";
  if (to === "PENDING") return "Mark pending";
  return "Move to open";
}

function eventText(event: TicketEvent): string {
  switch (event.type) {
    case "created":
      return "Consultation opened";
    case "assigned":
      return event.detail ? `Assigned to ${event.detail}` : "Doctor changed";
    case "status":
      return event.detail ? `Status changed: ${event.detail}` : "Status changed";
    case "priority":
      return event.detail ? `Urgency changed: ${event.detail}` : "Urgency changed";
    case "advice":
      return event.detail ?? "Doctor updated care plan";
    case "appointment":
      return event.detail ?? "Appointment updated";
    case "note":
      return "Clinical note added";
    case "reply":
      return "Reply sent";
    default:
      return event.type;
  }
}

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const ticket = getTicket(id);

  if (!ticket) notFound();
  if (user.role === "CUSTOMER" && ticket.customerId !== user.id) notFound();

  const isAgent = user.role === "AGENT";
  const messages = getMessages(id).filter((message) => isAgent || message.kind !== "note");
  const events = getEvents(id).slice().reverse().slice(0, 8);
  const agents = isAgent ? listAgents() : [];
  const appointment = getTicketAppointment(id);
  const firstReplyMinutes =
    ticket.firstResponseAt === null
      ? null
      : Math.max(1, Math.round((ticket.firstResponseAt - ticket.createdAt) / 60_000));

  const apTiming = appointment
    ? appointmentWindow(appointment.scheduledAt, appointment.durationMinutes)
    : null;

  return (
    <div>
      <Link href={isAgent ? "/inbox" : "/tickets"} className={`${btnGhost} -ml-2 mb-2`}>
        <IconArrowLeft size={14} />
        {isAgent ? "Consultations" : "My consultations"}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3 pb-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11.5px] text-faint tnum">{ticketRef(ticket.ref)}</span>
            <StatusPill status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            {ticket.condition ? (
              <span className="rounded border border-line bg-surface px-2 py-[2px] text-[11px] font-medium text-ink">
                {ticket.condition}
              </span>
            ) : null}
          </div>
          <h1 className="mt-2 text-[21px] font-semibold leading-7 tracking-[-0.015em] text-ink">
            {ticket.subject}
          </h1>
          <p className="mt-1 text-[12.5px] text-muted">
            Patient: {ticket.customerName}
            <span className="mx-1.5 text-line-strong">·</span>
            {fullDate(ticket.createdAt)}
            <span className="mx-1.5 text-line-strong">·</span>
            <span className="tnum">{messages.length}</span>{" "}
            {messages.length === 1 ? "message" : "messages"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!ticket.firstResponseAt && ticket.status !== "CLOSED" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-[3px] text-[11px] font-medium text-amber-800">
              <IconClock size={11} />
              Awaiting doctor review
            </span>
          ) : null}
          <Live channel={`ticket:${ticket.id}`} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="min-w-0">
          {ticket.condition || ticket.symptoms || ticket.onset ? (
            <Card className="mb-4 p-4 md:px-5">
              <h2 className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
                Clinical intake
              </h2>
              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] text-faint">Condition</div>
                  <div className="mt-0.5 text-[13px] font-medium text-ink">
                    {ticket.condition ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-faint">Onset / Duration</div>
                  <div className="mt-0.5 text-[13px] font-medium text-ink">
                    {ticket.onset ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-faint">Symptoms</div>
                  <div className="mt-0.5 text-[13px] text-ink">{ticket.symptoms ?? "—"}</div>
                </div>
              </div>
            </Card>
          ) : null}

          <AdviceCard ticketId={ticket.id} advice={ticket.doctorAdvice} isDoctor={isAgent} />

          <Card className="px-4 py-1.5 md:px-5">
            {messages.map((message, index) => {
              const isNote = message.kind === "note";
              return (
                <article
                  key={message.id}
                  className={`flex gap-3 py-4 ${index > 0 ? "border-t border-line" : ""} ${
                    isNote ? "-mx-4 bg-amber-50/55 px-4 md:-mx-5 md:px-5" : ""
                  }`}
                >
                  <Avatar
                    initials={message.authorInitials}
                    color={message.authorColor}
                    size={30}
                    title={message.authorName}
                  />
                  <div className="min-w-0 flex-1">
                    <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[12.5px] font-medium text-ink">
                        {message.authorName}
                      </span>
                      <span className="rounded border border-line px-1 py-[1px] text-[10px] font-medium uppercase tracking-[0.04em] text-faint">
                        {message.authorRole === "AGENT" ? "Doctor" : "Patient"}
                      </span>
                      {isNote ? (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-[1px] text-[10px] font-medium text-amber-800">
                          <IconLock size={9} />
                          Clinical note
                        </span>
                      ) : null}
                      <time
                        className="ml-auto text-[11px] text-faint tnum"
                        title={absoluteTime(message.createdAt)}
                      >
                        {absoluteTime(message.createdAt)}
                      </time>
                    </header>
                    <p
                      className={`mt-1.5 whitespace-pre-wrap text-[13.5px] leading-[1.65] ${
                        isNote
                          ? "border-l-2 border-amber-300 pl-3 text-[#4a3d18]"
                          : "text-[#27272a]"
                      }`}
                    >
                      {message.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </Card>

          <Composer
            ticketId={ticket.id}
            isAgent={isAgent}
            closed={ticket.status === "CLOSED"}
          />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {/* Online Appointment & Meet Card */}
          <Card className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
                Online appointment
              </h2>
              <Link href="/calendar" className="text-[11px] font-medium text-accent hover:underline">
                View calendar
              </Link>
            </div>

            {appointment ? (
              <div className="mt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-ink tnum">
                    {fullDate(appointment.scheduledAt)}
                  </span>
                  {apTiming && appointment.status === "SCHEDULED" ? (
                    <span
                      className={`rounded-full px-2 py-[2px] text-[10.5px] font-medium ${
                        apTiming.isLive
                          ? "bg-emerald-600 text-white"
                          : apTiming.isSoon
                            ? "bg-amber-100 text-amber-900"
                            : "bg-indigo-50 text-indigo-800"
                      }`}
                    >
                      {apTiming.label}
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2 py-[2px] text-[10.5px] font-medium text-emerald-700">
                      {appointment.status === "COMPLETED" ? "Completed" : "Scheduled"}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[12px] text-muted tnum">
                  {clockTime(appointment.scheduledAt)} · {appointment.durationMinutes} min
                </p>
                {appointment.notes ? (
                  <p className="mt-1.5 text-[12px] text-faint">{appointment.notes}</p>
                ) : null}

                {appointment.status === "SCHEDULED" ? (
                  <div className="mt-3 space-y-1.5">
                    <a
                      href={appointment.meetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${btnPrimary} h-8 w-full bg-accent text-[12px] hover:bg-[#3730a3]`}
                    >
                      <IconVideo size={13} />
                      Join Meet on time
                    </a>
                    {isAgent ? (
                      <form action={appointmentStatusAction}>
                        <input type="hidden" name="appointmentId" value={appointment.id} />
                        <input type="hidden" name="status" value="COMPLETED" />
                        <button
                          type="submit"
                          className={`${btnSecondary} h-7 w-full text-[11.5px]`}
                        >
                          Mark visit completed
                        </button>
                      </form>
                    ) : null}
                  </div>
                ) : null}

                {isAgent ? (
                  <ScheduleForm
                    ticketId={ticket.id}
                    ticketRef={ticket.ref}
                    existing={{
                      scheduledAt: appointment.scheduledAt,
                      durationMinutes: appointment.durationMinutes,
                      meetUrl: appointment.meetUrl,
                      notes: appointment.notes,
                    }}
                  />
                ) : null}
              </div>
            ) : isAgent ? (
              <div>
                <p className="mt-1.5 text-[12px] text-faint">
                  No video appointment scheduled yet. Set a time and Meet link below.
                </p>
                <ScheduleForm ticketId={ticket.id} ticketRef={ticket.ref} />
              </div>
            ) : (
              <div className="mt-2 flex items-start gap-2 text-[12px] text-faint">
                <IconCalendar size={14} className="mt-0.5 shrink-0" />
                <span>
                  Your doctor will schedule a video Meet time if a live consultation is needed.
                </span>
              </div>
            )}
          </Card>

          <Card className="p-3.5">
            <h2 className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
              Case details
            </h2>
            <div className="mt-1.5 divide-y divide-line">
              <DetailRow label="Status">
                <StatusPill status={ticket.status} />
              </DetailRow>
              <DetailRow label="Urgency">
                {isAgent ? (
                  <PrioritySelect ticketId={ticket.id} priority={ticket.priority} />
                ) : (
                  <PriorityBadge priority={ticket.priority} />
                )}
              </DetailRow>
              <DetailRow label="Doctor">
                {isAgent ? (
                  <AssigneeSelect ticketId={ticket.id} agentId={ticket.agentId} agents={agents} />
                ) : ticket.agentName ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Avatar
                      initials={ticket.agentInitials ?? "?"}
                      color={ticket.agentColor ?? "#a1a1aa"}
                      size={18}
                    />
                    {ticket.agentName}
                  </span>
                ) : (
                  <span className="text-faint">Unassigned</span>
                )}
              </DetailRow>
              <DetailRow label="First advice">
                <span className="tnum">{duration(firstReplyMinutes)}</span>
              </DetailRow>
              <DetailRow label="Last update">
                <span className="tnum">{relativeTime(ticket.updatedAt)}</span>
              </DetailRow>
            </div>

            {isAgent ? (
              <div className="mt-3 space-y-1.5 border-t border-line pt-3">
                {allowedTransitions(ticket.status).map((to) => (
                  <form key={to} action={statusAction}>
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <input type="hidden" name="status" value={to} />
                    <button
                      type="submit"
                      className={`${btnSecondary} h-8 w-full justify-start text-[12px]`}
                    >
                      {transitionLabel(ticket.status, to)}
                    </button>
                  </form>
                ))}
                {ticket.agentId === user.id ? null : (
                  <form action={claimAction}>
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <input type="hidden" name="agentId" value={user.id} />
                    <button
                      type="submit"
                      className={`${btnSecondary} h-8 w-full justify-start text-[12px]`}
                    >
                      {ticket.agentId ? "Assign to me" : "Take this case"}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-1.5 border-t border-line pt-3">
                {ticket.status === "CLOSED" ? (
                  <form action={statusAction}>
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <input type="hidden" name="status" value="OPEN" />
                    <button type="submit" className={`${btnSecondary} h-8 w-full text-[12px]`}>
                      Reopen consultation
                    </button>
                  </form>
                ) : (
                  <form action={statusAction}>
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <input type="hidden" name="status" value="CLOSED" />
                    <button type="submit" className={`${btnSecondary} h-8 w-full text-[12px]`}>
                      Close consultation
                    </button>
                  </form>
                )}
              </div>
            )}
          </Card>

          <Card className="p-3.5">
            <h2 className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
              {isAgent ? "Care participants" : "Your doctor"}
            </h2>
            <div className="mt-2.5 space-y-3">
              {isAgent ? (
                <div className="flex items-center gap-2.5">
                  <Avatar
                    initials={ticket.customerInitials}
                    color={ticket.customerColor}
                    size={26}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-ink">
                      {ticket.customerName}
                    </div>
                    <div className="truncate text-[11px] text-faint">
                      {ticket.customerCompany ?? "Patient"}
                    </div>
                  </div>
                </div>
              ) : null}
              {ticket.agentName ? (
                <div className="flex items-center gap-2.5">
                  <Avatar
                    initials={ticket.agentInitials ?? "?"}
                    color={ticket.agentColor ?? "#a1a1aa"}
                    size={26}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-ink">
                      {ticket.agentName}
                    </div>
                    <div className="truncate text-[11px] text-faint">Consultant doctor</div>
                  </div>
                </div>
              ) : (
                <p className="text-[12px] text-faint">
                  No doctor assigned yet. The next available doctor will take this case.
                </p>
              )}
            </div>
          </Card>

          <Card className="p-3.5">
            <h2 className="text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
              Activity
            </h2>
            <ol className="mt-2.5 space-y-2.5">
              {events.map((event) => (
                <li key={event.id} className="flex gap-2.5">
                  <span className="mt-[6px] size-1.5 shrink-0 rounded-full bg-line-strong" />
                  <div className="min-w-0">
                    <p className="text-[12px] leading-4 text-ink">{eventText(event)}</p>
                    <p className="mt-0.5 text-[10.5px] text-faint">
                      {relativeTime(event.createdAt)}
                      {event.actorName ? ` · ${event.actorName}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
    </div>
  );
}
