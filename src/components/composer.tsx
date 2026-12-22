"use client";

import { useActionState, useRef, useState } from "react";
import { replyAction, type FormState } from "@/app/actions";
import { IconCheck, IconLock, IconSend, IconSparkles } from "@/components/icons";
import { btnPrimary, btnSecondary } from "@/components/ui";

const CANNED_REPLIES: { label: string; text: string }[] = [
  {
    label: "Reviewing symptoms & advising",
    text: "Thank you for sharing your symptoms. I have reviewed your case and added initial care instructions in the Doctor's Advice panel above.",
  },
  {
    label: "Schedule video consultation",
    text: "Let's discuss this on a quick video call. I have scheduled an appointment on your Calendar with a Meet link — please join on time.",
  },
  {
    label: "Request vitals or lab report",
    text: "Before I finalize your treatment plan, could you share your latest temperature/blood pressure readings or any recent lab reports?",
  },
  {
    label: "Follow-up care & closing",
    text: "Glad to hear your symptoms are improving. I will close this consultation for now—reply anytime if symptoms return and it will reopen automatically.",
  },
];

export function Composer({
  ticketId,
  isAgent,
  closed,
}: {
  ticketId: string;
  isAgent: boolean;
  closed: boolean;
}) {
  const [kind, setKind] = useState<"reply" | "note">("reply");
  const [text, setText] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const [closeAfter, setCloseAfter] = useState(false);
  const [state, action, pending] = useActionState(replyAction, {} as FormState);
  const formRef = useRef<HTMLFormElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  // Clear the draft when a send completes. This runs during render, which React
  // supports for state that is derived from a prop change.
  const [clearedAt, setClearedAt] = useState<number | undefined>(undefined);
  if (state.sentAt && state.sentAt !== clearedAt) {
    setClearedAt(state.sentAt);
    setText("");
    setKind("reply");
    setCloseAfter(false);
    setShowTemplates(false);
  }

  const canSend = text.trim().length > 0 && !pending;
  const isNote = kind === "note";

  function insertTemplate(template: string) {
    setText((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${template}` : template));
    setShowTemplates(false);
    areaRef.current?.focus();
  }

  return (
    <form
      ref={formRef}
      action={action}
      className={`mt-4 rounded-[10px] border bg-surface ${
        isNote ? "border-amber-300" : "border-line"
      }`}
    >
      <input type="hidden" name="ticketId" value={ticketId} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="closeAfter" value={closeAfter ? "1" : "0"} />

      {isAgent ? (
        <div className="relative flex flex-wrap items-center justify-between gap-1 border-b border-line px-2 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setKind("reply")}
              className={`h-7 cursor-pointer rounded px-2 text-[12px] font-medium transition-colors ${
                kind === "reply"
                  ? "bg-[#f1f1f3] text-ink"
                  : "text-muted hover:bg-[#f7f7f8] hover:text-ink"
              }`}
            >
              Reply to patient
            </button>
            <button
              type="button"
              onClick={() => setKind("note")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2 text-[12px] font-medium transition-colors ${
                kind === "note"
                  ? "bg-amber-50 text-amber-900"
                  : "text-muted hover:bg-[#f7f7f8] hover:text-ink"
              }`}
            >
              <IconLock size={12} />
              Clinical note
            </button>
          </div>

          {!isNote ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowTemplates((v) => !v)}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-2 text-[12px] font-medium text-muted transition-colors hover:bg-[#f7f7f8] hover:text-ink"
              >
                <IconSparkles size={12} />
                Quick reply
              </button>
              {showTemplates ? (
                <div className="absolute right-0 z-10 mt-1 w-64 rounded-md border border-line bg-surface p-1 shadow-md">
                  {CANNED_REPLIES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => insertTemplate(item.text)}
                      className="block w-full cursor-pointer rounded px-2.5 py-1.5 text-left text-[12px] text-ink transition-colors hover:bg-[#f4f4f6]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <textarea
        ref={areaRef}
        name="body"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (canSend) {
              setCloseAfter(false);
              event.currentTarget.form?.requestSubmit();
            }
          }
        }}
        rows={4}
        placeholder={
          isNote
            ? "Write a private clinical note for the care team. Hidden from the patient."
            : "Write medical advice or a reply. The patient sees it in their consultation."
        }
        className="block min-h-[96px] w-full resize-none bg-transparent px-3.5 py-3 text-[13.5px] leading-6 text-ink placeholder:text-faint focus:outline-none"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2">
        <p className="text-[11.5px] text-faint">
          {isNote ? (
            <span className="inline-flex items-center gap-1.5 text-amber-800">
              <IconLock size={11} /> Clinical note, hidden from the patient
            </span>
          ) : closed ? (
            "The consultation is closed. A reply reopens it."
          ) : (
            "Enter to send, Shift + Enter for a new line"
          )}
        </p>
        <div className="flex items-center gap-2">
          {text.length > 3500 ? (
            <span className="text-[11px] text-faint tnum">{text.length}/5000</span>
          ) : null}
          {state.error ? <span className="text-[11.5px] text-red-600">{state.error}</span> : null}
          {isAgent && !isNote && !closed ? (
            <button
              type="submit"
              disabled={!canSend}
              onClick={() => setCloseAfter(true)}
              className={`${btnSecondary} h-9 px-3 text-[12.5px]`}
            >
              <IconCheck size={13} />
              Send &amp; close
            </button>
          ) : null}
          <button
            type="submit"
            disabled={!canSend}
            onClick={() => setCloseAfter(false)}
            className={btnPrimary}
          >
            <IconSend size={13} />
            {pending ? "Sending" : isNote ? "Add note" : "Send reply"}
          </button>
        </div>
      </div>
    </form>
  );
}
