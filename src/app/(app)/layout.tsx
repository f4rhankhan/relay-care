import type { ReactNode } from "react";
import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getOpenTicketCount, getUpcomingAppointmentCount } from "@/lib/tickets";
import { NavLink } from "@/components/nav-link";
import { Avatar } from "@/components/ui";
import { Logo } from "@/components/logo";
import { IconCalendar, IconInbox, IconLogOut, IconPlus, IconTicket } from "@/components/icons";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const isAgent = user.role === "AGENT";
  const openCount = isAgent ? getOpenTicketCount() : 0;
  const upcomingCount = getUpcomingAppointmentCount(user.id, user.role);

  const links = isAgent
    ? [
        { href: "/inbox", label: "Consultations", icon: <IconInbox size={15} />, exact: true, badge: openCount },
        { href: "/calendar", label: "Calendar", icon: <IconCalendar size={15} />, exact: true, badge: upcomingCount },
        { href: "/tickets", label: "All cases", icon: <IconTicket size={15} />, exact: true },
        { href: "/tickets/new", label: "New case", icon: <IconPlus size={15} />, exact: true },
      ]
    : [
        { href: "/tickets", label: "My consultations", icon: <IconTicket size={15} />, exact: true },
        { href: "/calendar", label: "Appointments", icon: <IconCalendar size={15} />, exact: true, badge: upcomingCount },
        { href: "/tickets/new", label: "New consult", icon: <IconPlus size={15} />, exact: true },
      ];

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[232px] flex-col border-r border-line bg-surface md:flex">
        <div className="flex h-14 items-center gap-2.5 px-4">
          <Logo />
          <Link href="/" className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
            Relay Care
          </Link>
          <span className="ml-auto rounded border border-line px-1.5 py-[1px] text-[10px] font-medium uppercase tracking-[0.06em] text-faint">
            Clinic
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 px-2.5 pt-1">
          {links.map((link) => (
            <NavLink key={link.href} {...link} />
          ))}
        </nav>

        <div className="border-t border-line p-2.5">
          <div className="flex items-center gap-2.5 rounded-md px-1.5 py-2">
            <Avatar initials={user.initials} color={user.color} size={28} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-medium text-ink">{user.name}</div>
              <div className="truncate text-[11px] text-faint">
                {isAgent ? (user.company ?? "Consultant doctor") : (user.company ?? "Patient")}
              </div>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                title="Sign out"
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-faint transition-colors hover:bg-[#f2f2f4] hover:text-ink"
              >
                <IconLogOut size={14} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-line bg-surface px-3 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={20} />
          <span className="text-[13.5px] font-semibold tracking-[-0.01em]">Relay</span>
        </Link>
        <nav className="ml-2 flex items-center gap-1">
          {links.map((link) => (
            <NavLink key={link.href} {...link} />
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Avatar initials={user.initials} color={user.color} size={24} />
          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign out"
              className="flex size-7 cursor-pointer items-center justify-center rounded-md text-faint transition-colors hover:bg-[#f2f2f4] hover:text-ink"
            >
              <IconLogOut size={14} />
            </button>
          </form>
        </div>
      </header>

      <main className="md:pl-[232px]">
        <div className="mx-auto w-full max-w-[1160px] px-4 py-6 md:px-8 md:py-7">{children}</div>
      </main>
    </div>
  );
}
