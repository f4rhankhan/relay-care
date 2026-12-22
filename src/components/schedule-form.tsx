"use client";

import { useActionState, useState } from "react";
import { scheduleAppointmentAction, type FormState } from "@/app/actions";
import { IconCalendar } from "@/components/icons";
import { btnPrimary, inputClass } from "@/components/ui";

function defaultDateStr(ts?: number): string {
  const d = ts ? new Date(ts) : new Date(Date.now() + 2 * 3_600_000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function defaultTimeStr(ts?: number): string {
  const d = ts ? new Date(ts) : new Date(Date.now() + 2 * 3_600_000);
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(Math.floor(d.getMinutes() / 15) * 15).padStart(2, "0");
  return `${hours}:${mins}`;
}

export function ScheduleForm({
  ticketId,
  ticketRef,
  existing,
}: {
  ticketId: string;
  ticketRef: number;
  existing?: {
    scheduledAt: number;
    durationMinutes: number;
    meetUrl: string;
    notes: string | null;
  } | null;
}) {
  const [open, setOpen] = useState(!existing);
  const [state, action, pending] = useActionState(scheduleAppointmentAction, {} as FormState);

  const [savedAt, setSavedAt] = useState<number | undefined>(undefined);
  if (state.sentAt && state.sentAt !== savedAt) {
    setSavedAt(state.sentAt);
    if (existing) setOpen(false);
  }

  if (!open && existing) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2.5 inline-flex h-7 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[11.5px] font-medium text-ink transition-colors hover:bg-[#fafafa]"
      >
        <IconCalendar size={12} />
        Reschedule time or Meet link
      </button>
    );
  }

  return (
    <form action={action} className="mt-3 space-y-2.5 border-t border-line pt-3">
      <input type="hidden" name="ticketId" value={ticketId} />

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="ap-date" className="mb-1 block text-[11px] font-medium text-muted">
            Date
          </label>
          <input
            id="ap-date"
            name="date"
            type="date"
            required
            defaultValue={defaultDateStr(existing?.scheduledAt)}
            className={`${inputClass} h-8 px-2 text-[12px]`}
          />
        </div>
        <div>
          <label htmlFor="ap-time" className="mb-1 block text-[11px] font-medium text-muted">
            Time
          </label>
          <input
            id="ap-time"
            name="time"
            type="time"
            required
            defaultValue={defaultTimeStr(existing?.scheduledAt)}
            className={`${inputClass} h-8 px-2 text-[12px]`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="ap-duration" className="mb-1 block text-[11px] font-medium text-muted">
            Duration
          </label>
          <select
            id="ap-duration"
            name="durationMinutes"
            defaultValue={String(existing?.durationMinutes ?? 25)}
            className={`${inputClass} h-8 px-2 text-[12px]`}
          >
            <option value="15">15 min</option>
            <option value="25">25 min</option>
            <option value="45">45 min</option>
          </select>
        </div>
        <div>
          <label htmlFor="ap-notes" className="mb-1 block text-[11px] font-medium text-muted">
            Visit note
          </label>
          <input
            id="ap-notes"
            name="notes"
            type="text"
            defaultValue={existing?.notes ?? ""}
            placeholder="Video check-in"
            className={`${inputClass} h-8 px-2 text-[12px]`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="ap-meet" className="mb-1 block text-[11px] font-medium text-muted">
          Meet link
        </label>
        <input
          id="ap-meet"
          name="meetUrl"
          type="url"
          defaultValue={existing?.meetUrl ?? `https://meet.google.com/rel-care-${ticketRef}`}
          placeholder={`https://meet.google.com/rel-care-${ticketRef}`}
          className={`${inputClass} h-8 px-2 font-mono text-[11.5px]`}
        />
      </div>

      {state.error ? <p className="text-[11.5px] text-red-600">{state.error}</p> : null}

      <div className="flex items-center gap-2">
        <button type="submit" disabled={pending} className={`${btnPrimary} h-8 flex-1 text-[12px]`}>
          <IconCalendar size={12} />
          {pending ? "Saving" : existing ? "Save schedule" : "Schedule Meet"}
        </button>
        {existing ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-8 cursor-pointer rounded-md border border-line px-2.5 text-[12px] text-muted hover:text-ink"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
