import type { ReactNode } from "react";
import type { Priority, Status } from "@/lib/types";

export const btnPrimary =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#17171a] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#2b2b31] disabled:cursor-not-allowed disabled:opacity-50";

export const btnSecondary =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-50";

export const btnGhost =
  "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-muted transition-colors hover:bg-[#f2f2f4] hover:text-ink";

export const inputClass =
  "w-full rounded-md border border-line bg-surface px-3 py-2 text-[13.5px] text-ink placeholder:text-faint focus:border-line-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-accent";

export function Avatar({
  initials,
  color,
  size = 28,
  title,
}: {
  initials: string;
  color: string;
  size?: number;
  title?: string;
}) {
  return (
    <span
      title={title}
      className="inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium text-white ring-1 ring-black/5"
      style={{
        backgroundColor: color,
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        letterSpacing: "0.01em",
      }}
    >
      {initials}
    </span>
  );
}

const statusStyles: Record<Status, { pill: string; dot: string; label: string }> = {
  OPEN: {
    pill: "border-blue-200 bg-blue-50 text-blue-700",
    dot: "bg-blue-600",
    label: "Open",
  },
  PENDING: {
    pill: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    label: "Pending",
  },
  CLOSED: {
    pill: "border-line bg-[#f4f4f5] text-muted",
    dot: "bg-[#a1a1aa]",
    label: "Closed",
  },
};

export function StatusPill({ status }: { status: Status }) {
  const style = statusStyles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-[3px] text-[11px] font-medium leading-none ${style.pill}`}
    >
      <span className={`size-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

const priorityStyles: Record<Priority, { dot: string; text: string; label: string }> = {
  LOW: { dot: "bg-[#b4b4bc]", text: "text-muted", label: "Low" },
  NORMAL: { dot: "bg-[#52525b]", text: "text-[#52525b]", label: "Normal" },
  HIGH: { dot: "bg-red-600", text: "text-red-700", label: "High" },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const style = priorityStyles[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${style.text}`}>
      <span className={`size-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[10px] border border-line bg-surface ${className}`}>{children}</div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 pb-5">
      <div className="min-w-0">
        <h1 className="text-[21px] font-semibold leading-7 tracking-[-0.015em] text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 text-[13px] text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3 flex size-9 items-center justify-center rounded-full border border-line bg-[#fafafa] text-muted">
        {icon}
      </div>
      <p className="text-[14px] font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-[13px] leading-5 text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-medium text-[#3f3f46]">
      {children}
    </label>
  );
}

export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-[7px]">
      <span className="text-[12px] text-muted">{label}</span>
      <div className="text-right text-[12.5px] font-medium text-ink">{children}</div>
    </div>
  );
}
