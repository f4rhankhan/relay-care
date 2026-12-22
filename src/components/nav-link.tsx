"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({
  href,
  label,
  icon,
  exact = false,
  badge,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
  badge?: number;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-8 items-center gap-2 rounded-md px-2.5 text-[13px] transition-colors ${
        active
          ? "bg-[#f1f1f3] font-medium text-ink"
          : "text-muted hover:bg-[#f7f7f8] hover:text-ink"
      }`}
    >
      <span className={active ? "text-ink" : "text-faint"}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {typeof badge === "number" && badge > 0 ? (
        <span className="rounded-full bg-[#e6e6ea] px-1.5 py-[1px] text-[10.5px] font-medium text-ink tnum">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
