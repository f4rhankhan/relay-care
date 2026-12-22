import Link from "next/link";
import { appointmentStatusAction } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { listAppointmentsSnapshot } from "@/lib/tickets";
import { appointmentWindow, clockTime, fullDate, ticketRef } from "@/lib/format";
import type { Appointment } from "@/lib/types";
import { Avatar, Card, EmptyState, PageHeader, btnPrimary, btnSecondary } from "@/components/ui";
import { IconCalendar, IconCheck, IconClock, IconVideo } from "@/components/icons";
import { Live } from "@/components/live";

const DAY = 86_400_000;

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayHeading(ts: number, nowMs: number): string {
  const key = dayKey(ts);
  const today = dayKey(nowMs);
  const tomorrow = dayKey(nowMs + DAY);
  if (key === today) return `Today · ${fullDate(ts)}`;
  if (key === tomorrow) return `Tomorrow · ${fullDate(ts)}`;
  return new Date(ts).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function AppointmentStatusBadge({ status }: { status: Appointment["status"] }) {
  if (status === "SCHEDULED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-[3px] text-[11px] font-medium text-indigo-700">
        <span className="size-1.5 rounded-full bg-accent" />
        Scheduled
      </span>
    );
  }
  if (status === "COMPLETED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-[3px] text-[11px] font-medium text-emerald-700">
        <span className="size-1.5 rounded-full bg-emerald-600" />
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-[#f4f4f5] px-2 py-[3px] text-[11px] font-medium text-muted">
      <span className="size-1.5 rounded-full bg-[#a1a1aa]" />
      Cancelled
    </span>
  );
}

export default async function CalendarPage() {
  const user = await requireUser();
  const isDoctor = user.role === "AGENT";

  const { nowMs, appointments: all } = listAppointmentsSnapshot(
    isDoctor ? {} : { patientId: user.id },
  );

  const upcoming = all.filter(
    (ap) => ap.status === "SCHEDULED" && ap.scheduledAt + ap.durationMinutes * 60_000 > nowMs - 30 * 60_000,
  );
  const past = all
    .filter((ap) => !upcoming.some((u) => u.id === ap.id))
    .slice()
    .reverse();

  const nextUp = upcoming[0] ?? null;

  // Build 7-day strip starting today.
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const ts = nowMs + i * DAY;
    const key = dayKey(ts);
    const count = upcoming.filter((ap) => dayKey(ap.scheduledAt) === key).length;
    const d = new Date(ts);
    return {
      key,
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
      isToday: i === 0,
      count,
    };
  });

  // Group upcoming by day key.
  const groups = new Map<string, { heading: string; items: Appointment[] }>();
  for (const ap of upcoming) {
    const key = dayKey(ap.scheduledAt);
    const group = groups.get(key) ?? { heading: dayHeading(ap.scheduledAt, nowMs), items: [] };
    group.items.push(ap);
    groups.set(key, group);
  }

  return (
    <div>
      <PageHeader
        title={isDoctor ? "Consultation calendar" : "Your appointments"}
        subtitle={
          isDoctor
            ? "Scheduled online video consultations and Meet links across your clinic."
            : "Your upcoming online doctor appointments. Join on time using the Meet link."
        }
        actions={<Live channel="inbox" />}
      />

      {/* 7-day calendar strip */}
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day) => (
          <Card
            key={day.key}
            className={`p-2.5 text-center ${
              day.isToday ? "border-accent/40 bg-indigo-50/30" : ""
            }`}
          >
            <div className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-faint">
              {day.weekday}
            </div>
            <div className="mt-1 text-[17px] font-semibold text-ink tnum">{day.dayNum}</div>
            <div className="mt-1 flex justify-center">
              {day.count > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-1.5 py-[1px] text-[10px] font-medium text-accent tnum">
                  {day.count} {day.count === 1 ? "visit" : "visits"}
                </span>
              ) : (
                <span className="text-[10px] text-faint">—</span>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Next / Live appointment highlight */}
      {nextUp ? (
        (() => {
          const timing = appointmentWindow(nextUp.scheduledAt, nextUp.durationMinutes);
          return (
            <Card className="mt-4 border-indigo-200 bg-gradient-to-r from-indigo-50/60 via-surface to-surface p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[11px] font-medium ${
                        timing.isLive
                          ? "bg-emerald-600 text-white"
                          : timing.isSoon
                            ? "bg-amber-100 text-amber-900"
                            : "bg-indigo-100 text-indigo-800"
                      }`}
                    >
                      <IconClock size={11} />
                      {timing.label}
                    </span>
                    <span className="font-mono text-[11.5px] text-faint tnum">
                      {ticketRef(nextUp.ticketRef)}
                    </span>
                    {nextUp.condition ? (
                      <span className="rounded border border-line bg-surface px-1.5 py-[1px] text-[11px] font-medium text-ink">
                        {nextUp.condition}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2 text-[16px] font-semibold tracking-[-0.01em] text-ink">
                    {nextUp.ticketSubject}
                  </h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {clockTime(nextUp.scheduledAt)} ({nextUp.durationMinutes} min)
                    <span className="mx-1.5 text-line-strong">·</span>
                    {isDoctor ? `Patient: ${nextUp.patientName}` : `With ${nextUp.doctorName}`}
                    {nextUp.notes ? (
                      <>
                        <span className="mx-1.5 text-line-strong">·</span>
                        {nextUp.notes}
                      </>
                    ) : null}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/tickets/${nextUp.ticketId}`} className={btnSecondary}>
                    Open case
                  </Link>
                  <a
                    href={nextUp.meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${btnPrimary} bg-accent hover:bg-[#3730a3]`}
                  >
                    <IconVideo size={14} />
                    Join Meet
                  </a>
                </div>
              </div>
            </Card>
          );
        })()
      ) : null}

      {/* Upcoming list */}
      <div className="mt-6">
        <h2 className="text-[13px] font-medium text-ink">Upcoming consultations</h2>
        {upcoming.length === 0 ? (
          <Card className="mt-2.5">
            <EmptyState
              icon={<IconCalendar size={16} />}
              title="No upcoming appointments"
              description={
                isDoctor
                  ? "Open any patient consultation case to schedule a video appointment and Meet link."
                  : "When your doctor schedules an online video consultation, the time and Meet link will appear here."
              }
            />
          </Card>
        ) : (
          <div className="mt-2.5 space-y-4">
            {Array.from(groups.entries()).map(([key, group]) => (
              <div key={key}>
                <h3 className="mb-2 text-[11.5px] font-medium uppercase tracking-[0.06em] text-faint">
                  {group.heading}
                </h3>
                <Card className="divide-y divide-line overflow-hidden">
                  {group.items.map((ap) => {
                    const timing = appointmentWindow(ap.scheduledAt, ap.durationMinutes);
                    const peerName = isDoctor ? ap.patientName : ap.doctorName;
                    const peerInitials = isDoctor ? ap.patientInitials : ap.doctorInitials;
                    const peerColor = isDoctor ? ap.patientColor : ap.doctorColor;

                    return (
                      <div
                        key={ap.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="w-[74px] shrink-0 pt-0.5">
                            <div className="text-[13.5px] font-semibold text-ink tnum">
                              {clockTime(ap.scheduledAt)}
                            </div>
                            <div className="text-[11px] text-faint tnum">
                              {ap.durationMinutes} min
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/tickets/${ap.ticketId}`}
                                className="text-[13.5px] font-medium text-ink hover:underline"
                              >
                                {ap.condition ?? ap.ticketSubject}
                              </Link>
                              <span className="font-mono text-[11px] text-faint tnum">
                                {ticketRef(ap.ticketRef)}
                              </span>
                              {timing.isLive || timing.isSoon ? (
                                <span className="rounded-full bg-amber-50 px-2 py-[1px] text-[10.5px] font-medium text-amber-800">
                                  {timing.label}
                                </span>
                              ) : null}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                              <span className="inline-flex items-center gap-1.5">
                                <Avatar initials={peerInitials} color={peerColor} size={18} />
                                {peerName}
                              </span>
                              {ap.symptoms ? (
                                <>
                                  <span className="text-line-strong">·</span>
                                  <span className="truncate max-w-[360px] text-faint">
                                    {ap.symptoms}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={ap.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${btnPrimary} h-8 px-3 text-[12px]`}
                          >
                            <IconVideo size={13} />
                            Join Meet
                          </a>
                          {isDoctor ? (
                            <>
                              <form action={appointmentStatusAction}>
                                <input type="hidden" name="appointmentId" value={ap.id} />
                                <input type="hidden" name="status" value="COMPLETED" />
                                <button
                                  type="submit"
                                  className={`${btnSecondary} h-8 px-2.5 text-[12px]`}
                                  title="Mark consultation completed"
                                >
                                  <IconCheck size={13} />
                                  Done
                                </button>
                              </form>
                              <form action={appointmentStatusAction}>
                                <input type="hidden" name="appointmentId" value={ap.id} />
                                <input type="hidden" name="status" value="CANCELLED" />
                                <button
                                  type="submit"
                                  className="h-8 cursor-pointer rounded-md px-2 text-[12px] text-faint hover:bg-[#f2f2f4] hover:text-ink"
                                >
                                  Cancel
                                </button>
                              </form>
                            </>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past & completed */}
      {past.length > 0 ? (
        <div className="mt-8">
          <h2 className="text-[13px] font-medium text-ink">Past &amp; completed visits</h2>
          <Card className="mt-2.5 divide-y divide-line overflow-hidden">
            {past.map((ap) => (
              <div
                key={ap.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-faint tnum">
                      {ticketRef(ap.ticketRef)}
                    </span>
                    <Link
                      href={`/tickets/${ap.ticketId}`}
                      className="truncate text-[13px] font-medium text-ink hover:underline"
                    >
                      {ap.condition ?? ap.ticketSubject}
                    </Link>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-faint">
                    {fullDate(ap.scheduledAt)} at {clockTime(ap.scheduledAt)}
                    <span className="mx-1.5 text-line-strong">·</span>
                    {isDoctor ? ap.patientName : ap.doctorName}
                  </p>
                </div>
                <AppointmentStatusBadge status={ap.status} />
              </div>
            ))}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
