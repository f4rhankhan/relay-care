import { redirect } from "next/navigation";
import { getSessionUser, homePath } from "@/lib/auth";
import { listAgents, listCustomers } from "@/lib/tickets";
import { Logo } from "@/components/logo";
import { IconChart, IconLock, IconUsers } from "@/components/icons";
import { DemoAccount, LoginForm } from "./login-form";

const points = [
  {
    icon: <IconLock size={14} />,
    title: "Symptom & condition intake",
    body: "Patients submit structured symptoms, onset, and urgency in seconds.",
  },
  {
    icon: <IconUsers size={14} />,
    title: "Doctor advice & care plans",
    body: "Doctors review cases, write clear medical advice, and chat live.",
  },
  {
    icon: <IconChart size={14} />,
    title: "Calendar & Meet consultations",
    body: "Scheduled online appointment times with one-click Meet links to join on time.",
  },
];

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(homePath(user));

  const agents = listAgents();
  const customers = listCustomers().slice(0, 3);
  const demo = [...agents, ...customers];

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_440px]">
      <section className="relative hidden flex-col justify-between bg-[#111114] p-10 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <Logo size={26} tone="light" />
          <span className="text-[15px] font-semibold tracking-[-0.01em]">Relay Care</span>
          <span className="ml-1 rounded border border-white/15 px-1.5 py-[1px] text-[10px] font-medium uppercase tracking-[0.08em] text-white/50">
            Telehealth
          </span>
        </div>

        <div className="max-w-[420px]">
          <h2 className="text-[30px] font-semibold leading-[1.18] tracking-[-0.02em]">
            Online medical consultations, organized.
          </h2>
          <p className="mt-3 text-[13.5px] leading-6 text-white/55">
            Patients share symptoms and conditions, doctors deliver advice, and video appointments stay on schedule.
          </p>

          <ul className="mt-8 space-y-5">
            {points.map((point) => (
              <li key={point.title} className="flex gap-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-white/12 bg-white/[0.06] text-white/70">
                  {point.icon}
                </span>
                <span>
                  <span className="block text-[13px] font-medium text-white/90">{point.title}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-5 text-white/50">
                    {point.body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11.5px] text-white/35">
          Demo build. Data lives in a local SQLite file and resets when you delete it.
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[352px]">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <Logo />
            <span className="text-[14px] font-semibold tracking-[-0.01em]">Relay</span>
          </div>

          <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-ink">Sign in</h1>
          <p className="mt-1 text-[13px] text-muted">
            Use a demo account, or the credentials from your invitation.
          </p>

          <div className="mt-6">
            <LoginForm />
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-faint">
              Demo accounts
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="space-y-1.5">
            {demo.map((account) => (
              <DemoAccount
                key={account.id}
                id={account.id}
                name={account.name}
                role={account.role}
                company={account.company}
                initials={account.initials}
                color={account.color}
              />
            ))}
          </div>

          <p className="mt-5 text-[11.5px] leading-5 text-faint">
            Every demo account uses the password <span className="font-mono">demo1234</span>. Open
            two windows to see the live thread update in both.
          </p>
        </div>
      </section>
    </div>
  );
}
