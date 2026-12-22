"use client";

import { useRef } from "react";
import { claimAction, priorityAction } from "@/app/actions";
import type { Priority, User } from "@/lib/types";

export function PrioritySelect({
  ticketId,
  priority,
}: {
  ticketId: string;
  priority: Priority;
}) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={priorityAction}>
      <input type="hidden" name="ticketId" value={ticketId} />
      <select
        name="priority"
        aria-label="Ticket priority"
        defaultValue={priority}
        key={priority}
        onChange={() => formRef.current?.requestSubmit()}
        className="h-7 cursor-pointer rounded border border-line bg-surface px-2 text-[12px] font-medium text-ink focus:border-line-strong focus:outline-none"
      >
        <option value="LOW">Low</option>
        <option value="NORMAL">Normal</option>
        <option value="HIGH">High</option>
      </select>
    </form>
  );
}

export function AssigneeSelect({
  ticketId,
  agentId,
  agents,
}: {
  ticketId: string;
  agentId: string | null;
  agents: User[];
}) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={claimAction}>
      <input type="hidden" name="ticketId" value={ticketId} />
      <select
        name="agentId"
        aria-label="Ticket assignee"
        defaultValue={agentId ?? ""}
        key={agentId ?? "unassigned"}
        onChange={(e) => {
          if (e.target.value) formRef.current?.requestSubmit();
        }}
        className="h-7 max-w-[164px] cursor-pointer rounded border border-line bg-surface px-2 text-[12px] font-medium text-ink focus:border-line-strong focus:outline-none"
      >
        {!agentId ? (
          <option value="" disabled>
            Unassigned
          </option>
        ) : null}
        {agents.map((agent) => (
          <option key={agent.id} value={agent.id}>
            {agent.name}
          </option>
        ))}
      </select>
    </form>
  );
}
