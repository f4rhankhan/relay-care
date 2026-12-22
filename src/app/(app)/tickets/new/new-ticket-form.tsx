"use client";

import { useActionState } from "react";
import { createTicketAction, type FormState } from "@/app/actions";
import type { User } from "@/lib/types";
import { FieldLabel, btnPrimary, inputClass } from "@/components/ui";
import { IconSend } from "@/components/icons";

export function NewTicketForm({ customers }: { customers?: User[] }) {
  const [state, action, pending] = useActionState(createTicketAction, {} as FormState);

  return (
    <form action={action} className="space-y-4">
      {customers && customers.length > 0 ? (
        <div>
          <FieldLabel htmlFor="customerId">Patient</FieldLabel>
          <select id="customerId" name="customerId" defaultValue={customers[0].id} className={`${inputClass} h-9`}>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
                {customer.company ? ` (${customer.company})` : ""}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="condition">Disease / Condition</FieldLabel>
          <input
            id="condition"
            name="condition"
            maxLength={100}
            placeholder="e.g. Migraine, Fever, Skin Rash"
            className={inputClass}
          />
        </div>
        <div>
          <FieldLabel htmlFor="onset">How long (Onset)</FieldLabel>
          <input
            id="onset"
            name="onset"
            maxLength={60}
            placeholder="e.g. 3 days, 2 weeks"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="symptoms">Key symptoms</FieldLabel>
        <input
          id="symptoms"
          name="symptoms"
          maxLength={200}
          placeholder="e.g. Fever 101°F, dry cough, body aches, fatigue"
          className={inputClass}
        />
      </div>

      <div>
        <FieldLabel htmlFor="subject">Consultation summary</FieldLabel>
        <input
          id="subject"
          name="subject"
          required
          maxLength={140}
          placeholder="Short summary for the doctor"
          className={inputClass}
        />
      </div>

      <div>
        <FieldLabel htmlFor="priority">Urgency</FieldLabel>
        <select id="priority" name="priority" defaultValue="NORMAL" className={`${inputClass} h-9`}>
          <option value="LOW">Low: routine check-in or mild question</option>
          <option value="NORMAL">Normal: ongoing symptoms needing medical advice</option>
          <option value="HIGH">High: severe pain, high fever, or urgent consult</option>
        </select>
        <p className="mt-1.5 text-[11.5px] text-faint">
          For life-threatening emergencies, call local emergency services immediately.
        </p>
      </div>

      <div>
        <FieldLabel htmlFor="body">Detailed description</FieldLabel>
        <textarea
          id="body"
          name="body"
          required
          rows={6}
          maxLength={5000}
          placeholder="Describe your symptoms, any medications you've tried, allergies, and preferred times for a video call."
          className={`${inputClass} resize-y leading-6`}
        />
      </div>

      {state.error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-[11.5px] text-faint">
          Assigned automatically to the available doctor with the lightest queue.
        </p>
        <button type="submit" disabled={pending} className={btnPrimary}>
          <IconSend size={13} />
          {pending ? "Submitting" : "Submit consultation"}
        </button>
      </div>
    </form>
  );
}
