"use client";

import { useActionState, useState } from "react";
import { saveAdviceAction, type FormState } from "@/app/actions";
import { IconCheck, IconNote } from "@/components/icons";
import { Card, btnPrimary, btnSecondary, inputClass } from "@/components/ui";

export function AdviceCard({
  ticketId,
  advice,
  isDoctor,
}: {
  ticketId: string;
  advice: string | null;
  isDoctor: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(advice ?? "");
  const [state, action, pending] = useActionState(saveAdviceAction, {} as FormState);

  const [savedAt, setSavedAt] = useState<number | undefined>(undefined);
  if (state.sentAt && state.sentAt !== savedAt) {
    setSavedAt(state.sentAt);
    setEditing(false);
  }

  if (!advice && !isDoctor) {
    return null;
  }

  return (
    <Card className="mb-4 border-teal-200/80 bg-teal-50/35 p-4 md:px-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-md bg-teal-100 text-teal-800">
            <IconNote size={13} />
          </span>
          <h2 className="text-[13px] font-semibold text-ink">Doctor&apos;s advice &amp; care plan</h2>
        </div>

        {isDoctor && !editing ? (
          <button
            type="button"
            onClick={() => {
              setText(advice ?? "");
              setEditing(true);
            }}
            className={`${btnSecondary} h-7 px-2.5 text-[11.5px]`}
          >
            {advice ? "Edit advice" : "Add advice"}
          </button>
        ) : null}
      </div>

      {editing && isDoctor ? (
        <form action={action} className="mt-3 space-y-2.5">
          <input type="hidden" name="ticketId" value={ticketId} />
          <textarea
            name="advice"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="Write diagnosis notes, medication dosage, home care steps, and when to follow up..."
            className={`${inputClass} resize-y bg-surface leading-6`}
          />
          {state.error ? <p className="text-[11.5px] text-red-600">{state.error}</p> : null}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={`${btnSecondary} h-8 px-2.5 text-[12px]`}
            >
              Cancel
            </button>
            <button type="submit" disabled={pending} className={`${btnPrimary} h-8 px-3 text-[12px]`}>
              <IconCheck size={13} />
              {pending ? "Saving" : "Save advice"}
            </button>
          </div>
        </form>
      ) : advice ? (
        <p className="mt-2.5 whitespace-pre-wrap text-[13.5px] leading-[1.65] text-[#1f2937]">
          {advice}
        </p>
      ) : (
        <p className="mt-2 text-[12.5px] text-muted">
          No formal care plan added yet. Click &ldquo;Add advice&rdquo; to publish instructions for the patient.
        </p>
      )}
    </Card>
  );
}
