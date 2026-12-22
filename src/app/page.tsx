import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, homePath } from "@/lib/auth";
import { listAgents, listCustomers } from "@/lib/tickets";
import { Logo } from "@/components/logo";
import { Avatar, PriorityBadge, StatusPill } from "@/components/ui";
import {
  IconCalendar,
  IconChart,
  IconChevronRight,
  IconClock,
  IconInbox,
  IconLock,
  IconNote,
  IconPlus,
  IconSparkles,
  IconTicket,
  IconUsers,
  IconVideo,
} from "@/components/icons";
import { DemoAccount } from "./login/login-form";

export const metadata: Metadata = {
  title: "Relay Care · Online Consultation & Clinic Desk",
  description:
    "Online medical consultations with symptom intake, doctor advice, and scheduled video appointments.",
};

const features = [
  {
    icon: <IconNote size={16} />,
    title: "Structured symptom intake",
    body: "Patients share their condition, symptoms, onset and urgency in a guided form so doctors start with the full picture instead of a vague message.",
  },
  {
    icon: <IconSparkles size={16} />,
    title: "Doctor advice & care plans",
    body: "Every case has a dedicated Doctor's Advice panel. Doctors save a plan that stays visible to the patient across visits.",
  },
  {
    icon: <IconUsers size={16} />,
    title: "Automatic assignment",
    body: "New consultations are routed in a single SQL statement to the doctor carrying the lightest active caseload.",
  },
  {
    icon: <IconInbox size={16} />,
    title: "Live shared inbox",
    body: "Updates stream over Server-Sent Events. A reply sent from the clinic appears in the patient's window without a reload, and the status pill flips with it.",
  },
  {
    icon: <IconCalendar size={16} />,
    title: "Video visits & calendar",
    body: "Schedule a consultation with a duration and Meet link. Upcoming appointments appear on the shared calendar for doctor and patient.",
  },
  {
    icon: <IconChart size={16} />,
    title: "First-reply insights",
    body: "The desk tracks time to first doctor reply and shows a seven-day chart, so you can see where patients are waiting.",
  },
];

const steps = [
  {
    number: "01",
    title: "Patient opens a consultation",
    body: "Symptoms, condition, onset and priority are captured up front. A doctor is assigned automatically and the ticket enters the state machine as Open.",
  },
  {
    number: "02",
    title: "Doctor reviews and responds",
    body: "Replying moves the case to Pending, records the first response time, and opens a live thread. Private notes stay internal to the clinic.",
  },
  {
    number: "03",
    title: "Follow up and close the loop",
    body: "Book a video appointment, update the care plan, and close the case when resolved. A patient reply reopens it and brings it back to the inbox.",
  },
];

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect(homePath(user));

  const agents = listAgents();
  const customers = listCustomers().slice(0, 3);
  const demoAccounts = [...agents, ...customers];

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center gap-3 px-4 md:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <Logo size={24} />
            <span className="whitespace-nowrap text-[14px] font-semibold tracking-[-0.01em] text-ink">
              Relay Care
            </span>
            <span className="hidden rounded border border-line px-1.5 py-[1px] text-[10px] font-medium uppercase tracking-[0.08em] text-faint sm:inline">
              Telehealth
            </span>
          </Link>

          <nav className="ml-6 hidden items-center gap-0.5 md:flex">
            <a
              href="#features"
              className="rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-[#f2f2f4] hover:text-ink"
            >
              Features
            </a>
            <a
              href="#how"
              className="rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-[#f2f2f4] hover:text-ink"
            >
              How it works
            </a>
            <a
              href="#demo"
              className="rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-[#f2f2f4] hover:text-ink"
            >
              Demo accounts
            </a>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="hidden h-9 items-center rounded-md px-3 text-[13px] font-medium text-muted transition-colors hover:bg-[#f2f2f4] hover:text-ink sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#17171a] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#2b2b31] sm:px-3.5"
            >
              <span className="sm:hidden">Open desk</span>
              <span className="hidden sm:inline">Open the desk</span>
              <IconChevronRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(60% 55% at 85% 10%, rgba(67,56,202,0.10), transparent 70%), radial-gradient(45% 40% at 8% 90%, rgba(15,118,110,0.08), transparent 70%)",
            }}
            aria-hidden="true"
          />
          <div className="relative mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-12 px-4 py-12 sm:py-16 md:px-8 md:py-24 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-center">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
                <span className="h-px w-4 bg-current" />
                Online consultation desk
              </span>
              <h1 className="mt-4 break-words text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink min-[400px]:text-[38px] sm:text-[46px] lg:text-[56px]">
                Online medical consultations,
                <span className="block text-[#4338ca]">organized.</span>
              </h1>
              <p className="mt-4 max-w-[46ch] text-[14.5px] leading-6 text-muted sm:mt-5 sm:text-[15.5px] sm:leading-7">
                Relay Care brings symptom intake, doctor advice, live threads and video visits into one
                calm clinic desk. Doctors see every case in order; patients always know what happens next.
              </p>

              <div className="mt-7 flex flex-col items-stretch gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#4338ca] px-5 text-[14px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(67,56,202,0.85)] transition-colors hover:bg-[#3730a3]"
                >
                  Open the clinic desk
                  <IconChevronRight size={15} />
                </Link>
                <a
                  href="#demo"
                  className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line bg-surface px-5 text-[14px] font-medium text-ink transition-colors hover:bg-[#fafafa]"
                >
                  Try a demo account
                </a>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-[12.5px] text-muted sm:mt-8 sm:gap-x-6">
                <li className="flex items-center gap-2 whitespace-nowrap">
                  <IconLock size={14} className="shrink-0 text-[#0f766e]" />
                  Role-aware access
                </li>
                <li className="flex items-center gap-2 whitespace-nowrap">
                  <IconClock size={14} className="shrink-0 text-[#0f766e]" />
                  Live without reloads
                </li>
                <li className="flex items-center gap-2 whitespace-nowrap">
                  <IconVideo size={14} className="shrink-0 text-[#0f766e]" />
                  Video appointments
                </li>
              </ul>
            </div>

            {/* Product preview */}
            <div className="relative min-w-0">
              <div className="rounded-[16px] border border-[#26262b] bg-[#111114] p-3 shadow-[0_34px_80px_-40px_rgba(17,17,20,0.65)]">
                <div className="flex items-center gap-1.5 px-1.5 pb-3 pt-1">
                  <span className="size-2 rounded-full bg-white/15" />
                  <span className="size-2 rounded-full bg-white/15" />
                  <span className="size-2 rounded-full bg-white/15" />
                  <span className="ml-3 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10.5px] text-white/45">
                    relay-care / inbox
                  </span>
                </div>

                <div className="rounded-[11px] bg-canvas p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-faint">
                        Consultations
                      </p>
                      <p className="mt-0.5 text-[15px] font-semibold tracking-[-0.015em] text-ink">
                        Shared inbox
                      </p>
                    </div>
                    <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#17171a] px-2.5 text-[11.5px] font-medium text-white">
                      <IconPlus size={13} />
                      New consult
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-2">
                    <div className="rounded-lg border border-line bg-surface p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar initials="PN" color="#be123c" size={22} />
                          <span className="truncate text-[12.5px] font-medium text-ink">
                            Priya Nair
                          </span>
                          <span className="text-[11px] text-faint">#1053</span>
                        </div>
                        <StatusPill status="OPEN" />
                      </div>
                      <p className="mt-2 truncate text-[12.5px] font-medium text-ink">
                        Recurring throbbing migraine with light sensitivity
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-faint">
                        <span>Migraine / Severe Headache</span>
                        <PriorityBadge priority="HIGH" />
                      </div>
                    </div>

                    <div className="rounded-lg border border-line bg-surface p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar initials="AC" color="#1d4ed8" size={22} />
                          <span className="truncate text-[12.5px] font-medium text-ink">
                            Alex Chen
                          </span>
                          <span className="text-[11px] text-faint">#1051</span>
                        </div>
                        <StatusPill status="PENDING" />
                      </div>
                      <div className="mt-2.5 flex items-start gap-2">
                        <Avatar initials="MR" color="#4f46e5" size={20} />
                        <p className="rounded-lg rounded-tl-sm bg-[#eef0ff] px-2.5 py-1.5 text-[11.5px] leading-[1.5] text-[#2e2a72]">
                          I&apos;ve added a 7-day recovery plan to your Advice panel. Let&apos;s review it
                          on video tomorrow.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-line bg-surface p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar initials="TO" color="#b45309" size={22} />
                          <span className="truncate text-[12.5px] font-medium text-ink">
                            Tom Okafor
                          </span>
                          <span className="text-[11px] text-faint">#1048</span>
                        </div>
                        <StatusPill status="CLOSED" />
                      </div>
                      <p className="mt-2 truncate text-[12.5px] text-muted">
                        Follow-up blood pressure readings review
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-4 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[11.5px] font-medium text-muted shadow-[0_16px_36px_-20px_rgba(24,24,27,0.45)] sm:flex">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live thread updates over SSE
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 border-b border-line bg-surface">
          <div className="mx-auto w-full max-w-[1120px] px-4 py-16 md:px-8 md:py-20">
            <div className="max-w-[560px]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
                Everything in one desk
              </span>
              <h2 className="mt-3 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[36px]">
                Built for calm, safe consultations.
              </h2>
              <p className="mt-3 text-[14.5px] leading-6 text-muted">
                Every feature maps to a moment in the patient journey, from the first symptom to the
                final follow-up.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <article key={feature.title} className="bg-surface p-6">
                  <span className="flex size-9 items-center justify-center rounded-lg border border-line bg-canvas text-accent">
                    {feature.icon}
                  </span>
                  <h3 className="mt-4 text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-6 text-muted">{feature.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16 border-b border-line">
          <div className="mx-auto w-full max-w-[1120px] px-4 py-16 md:px-8 md:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
                  How it works
                </span>
                <h2 className="mt-3 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[36px]">
                  Three steps from symptom to care plan.
                </h2>
                <p className="mt-3 max-w-[40ch] text-[14.5px] leading-6 text-muted">
                  A small, explicit state machine keeps the desk honest: every status change and reply
                  is recorded on the ticket timeline.
                </p>
                <Link
                  href="/login"
                  className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent hover:text-[#3730a3]"
                >
                  See it in action
                  <IconChevronRight size={15} />
                </Link>
              </div>

              <ol className="space-y-3">
                {steps.map((step) => (
                  <li
                    key={step.number}
                    className="flex gap-4 rounded-[12px] border border-line bg-surface p-5"
                  >
                    <span className="tnum flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#111114] text-[12px] font-semibold text-white">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-[13px] leading-6 text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Demo accounts */}
        <section id="demo" className="scroll-mt-16 bg-surface">
          <div className="mx-auto w-full max-w-[1120px] px-4 py-16 md:px-8 md:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-muted">
                  <IconTicket size={13} />
                  Demo workspace
                </span>
                <h2 className="mt-4 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[36px]">
                  Explore both sides of the desk.
                </h2>
                <p className="mt-3 max-w-[42ch] text-[14.5px] leading-6 text-muted">
                  Pick a doctor or a patient below and you are signed straight in. Open a second browser
                  window as the other side to watch a thread update live.
                </p>
                <p className="mt-4 text-[12.5px] leading-5 text-faint">
                  Every demo account uses the password{" "}
                  <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11.5px] text-muted">
                    demo1234
                  </span>{" "}
                  if you prefer to type it on the{" "}
                  <Link href="/login" className="font-medium text-accent hover:text-[#3730a3]">
                    sign-in page
                  </Link>
                  , where you can also create a new patient account.
                </p>
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <IconUsers size={14} className="text-accent" />
                    2 doctors
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IconTicket size={14} className="text-accent" />
                    3 patients
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IconCalendar size={14} className="text-accent" />
                    8 seeded cases
                  </span>
                </div>
              </div>

              <div className="min-w-0 rounded-[14px] border border-line bg-canvas p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                    One-click sign in
                  </p>
                  <span className="text-[11px] text-faint">No password needed</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {demoAccounts.map((account) => (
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
                <p className="mt-3 px-1 text-[11px] leading-4 text-faint">
                  Doctors land on the shared inbox and calendar; patients land on their consultations.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-8">
          <div className="flex items-center gap-2.5">
            <Logo size={22} />
            <span className="text-[12.5px] font-medium text-ink">Relay Care</span>
            <span className="text-[11.5px] text-faint">· Online consultation &amp; clinic desk</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-faint">
            <span>Next.js 16 · SQLite · Tailwind CSS</span>
            <Link href="/login" className="text-muted transition-colors hover:text-ink">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
