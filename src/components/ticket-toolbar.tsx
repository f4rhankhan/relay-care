"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Priority, Status, User } from "@/lib/types";
import type { TicketSort } from "@/lib/tickets";
import { IconClock, IconSearch, IconX } from "@/components/icons";

const STATUS_TABS: { key: Status | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "OPEN", label: "Open" },
  { key: "PENDING", label: "Pending" },
  { key: "CLOSED", label: "Closed" },
];

type FilterState = {
  status: Status | "ALL";
  priority: Priority | "ALL";
  agent: string;
  q: string;
  unanswered: boolean;
  sort: TicketSort;
};

function buildUrl(basePath: string, next: Partial<FilterState>, current: FilterState): string {
  const merged = { ...current, ...next };
  const params = new URLSearchParams();
  if (merged.status !== "ALL") params.set("status", merged.status);
  if (merged.priority !== "ALL") params.set("priority", merged.priority);
  if (merged.agent !== "ALL") params.set("agent", merged.agent);
  if (merged.q.trim()) params.set("q", merged.q.trim());
  if (merged.unanswered) params.set("unanswered", "1");
  if (merged.sort !== "updated") params.set("sort", merged.sort);
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function TicketToolbar({
  basePath,
  mode,
  currentUserId,
  agents = [],
  counts,
  filters,
}: {
  basePath: string;
  mode: "agent" | "customer";
  currentUserId: string;
  agents?: User[];
  counts: Record<Status | "ALL", number>;
  filters: FilterState;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState(filters.q);
  const [prevQ, setPrevQ] = useState(filters.q);
  if (filters.q !== prevQ) {
    setPrevQ(filters.q);
    setSearch(filters.q);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const hasActiveFilters =
    filters.status !== "ALL" ||
    filters.priority !== "ALL" ||
    filters.agent !== "ALL" ||
    Boolean(filters.q.trim()) ||
    filters.unanswered ||
    filters.sort !== "updated";

  function apply(next: Partial<FilterState>) {
    router.push(buildUrl(basePath, next, filters), { scroll: false });
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 rounded-md border border-line bg-surface p-0.5">
          {STATUS_TABS.map((tab) => {
            const active = filters.status === tab.key;
            const href = buildUrl(basePath, { status: tab.key }, filters);
            return (
              <Link
                key={tab.key}
                href={href}
                scroll={false}
                className={`inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-[12px] transition-colors ${
                  active ? "bg-[#f1f1f3] font-medium text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {tab.label}
                <span className="text-[10.5px] text-faint tnum">{counts[tab.key]}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              apply({ q: search });
            }}
            className="relative"
          >
            <IconSearch
              size={13}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-faint"
            />
            <input
              ref={inputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                mode === "agent"
                  ? "Search #ref, condition, symptoms, patient…"
                  : "Search #ref, condition, symptoms…"
              }
              aria-label="Search tickets"
              className="h-8 w-[220px] rounded-md border border-line bg-surface pr-7 pl-8 text-[12.5px] text-ink placeholder:text-faint focus:border-line-strong focus:outline-none sm:w-[250px]"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  if (filters.q) apply({ q: "" });
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-faint hover:text-ink"
              >
                <IconX size={12} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-line bg-[#fafafa] px-1 text-[10px] font-medium text-faint">
                /
              </kbd>
            )}
          </form>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => apply({ priority: e.target.value as Priority | "ALL" })}
            className="h-8 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[12px] text-ink focus:border-line-strong focus:outline-none"
          >
            <option value="ALL">All urgency</option>
            <option value="HIGH">High urgency</option>
            <option value="NORMAL">Normal urgency</option>
            <option value="LOW">Low urgency</option>
          </select>

          {mode === "agent" ? (
            <>
              <select
                aria-label="Filter by assignee"
                value={filters.agent}
                onChange={(e) => apply({ agent: e.target.value })}
                className="h-8 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[12px] text-ink focus:border-line-strong focus:outline-none"
              >
                <option value="ALL">All doctors</option>
                <option value={currentUserId}>Assigned to me</option>
                <option value="UNASSIGNED">Unassigned</option>
                {agents
                  .filter((a) => a.id !== currentUserId)
                  .map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
              </select>

              <button
                type="button"
                onClick={() => apply({ unanswered: !filters.unanswered })}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[12px] transition-colors ${
                  filters.unanswered
                    ? "border-amber-300 bg-amber-50 font-medium text-amber-900"
                    : "border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                <IconClock size={12} />
                No first reply
              </button>
            </>
          ) : null}

          <select
            aria-label="Sort tickets"
            value={filters.sort}
            onChange={(e) => apply({ sort: e.target.value as TicketSort })}
            className="h-8 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[12px] text-ink focus:border-line-strong focus:outline-none"
          >
            <option value="updated">Sort: Last updated</option>
            <option value="newest">Sort: Newest</option>
            <option value="priority">Sort: Priority</option>
          </select>

          {hasActiveFilters ? (
            <Link
              href={basePath}
              scroll={false}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[12px] text-muted hover:bg-[#f2f2f4] hover:text-ink"
            >
              <IconX size={12} />
              Reset
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
