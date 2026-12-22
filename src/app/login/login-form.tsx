"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { demoLoginAction, loginAction, registerAction, type FormState } from "@/app/actions";
import { FieldLabel, btnPrimary } from "@/components/ui";
import { IconChevronRight } from "@/components/icons";
import type { Role } from "@/lib/types";

const inputClass =
  "h-10 w-full rounded-md border border-line bg-surface px-3 text-[13.5px] text-ink placeholder:text-faint focus:border-line-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-accent";

export function LoginForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signInAction, signInPending] = useActionState(loginAction, {} as FormState);
  const [signUpState, signUpAction, signUpPending] = useActionState(registerAction, {} as FormState);

  const error = mode === "signin" ? signInState.error : signUpState.error;

  return (
    <div>
      <div className="mb-4 flex rounded-md border border-line bg-[#f7f7f8] p-0.5">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`h-8 flex-1 cursor-pointer rounded text-[12.5px] font-medium transition-colors ${
            mode === "signin" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`h-8 flex-1 cursor-pointer rounded text-[12.5px] font-medium transition-colors ${
            mode === "signup" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
          }`}
        >
          Create account
        </button>
      </div>

      {mode === "signin" ? (
        <form action={signInAction} className="space-y-3.5">
          <div>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className={inputClass}
            />
          </div>
          {error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={signInPending} className={`${btnPrimary} h-10 w-full`}>
            {signInPending ? "Signing in" : "Sign in"}
          </button>
        </form>
      ) : (
        <form action={signUpAction} className="space-y-3">
          <div>
            <FieldLabel htmlFor="reg-name">Full name</FieldLabel>
            <input
              id="reg-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              placeholder="Jordan Lee"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="reg-company">Health plan / notes (optional)</FieldLabel>
            <input
              id="reg-company"
              name="company"
              type="text"
              autoComplete="organization"
              placeholder="Care Standard · Age 30"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="reg-email">Work email</FieldLabel>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="jordan@acme.com"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="reg-password">Password</FieldLabel>
            <input
              id="reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              placeholder="At least 6 characters"
              className={inputClass}
            />
          </div>
          {error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={signUpPending} className={`${btnPrimary} h-10 w-full`}>
            {signUpPending ? "Creating account" : "Create patient account"}
          </button>
        </form>
      )}
    </div>
  );
}

export function DemoAccount({
  id,
  name,
  role,
  company,
  initials,
  color,
}: {
  id: string;
  name: string;
  role: Role;
  company: string | null;
  initials: string;
  color: string;
}) {
  return (
    <form action={demoLoginAction}>
      <input type="hidden" name="userId" value={id} />
      <DemoSubmit name={name} role={role} company={company} initials={initials} color={color} />
    </form>
  );
}

function DemoSubmit({
  name,
  role,
  company,
  initials,
  color,
}: {
  name: string;
  role: Role;
  company: string | null;
  initials: string;
  color: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex h-[46px] w-full cursor-pointer items-center gap-2.5 rounded-md border border-line bg-surface px-2.5 text-left transition-colors hover:border-line-strong hover:bg-[#fafafa] disabled:opacity-60"
    >
      <span
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white ring-1 ring-black/5"
        style={{ backgroundColor: color }}
      >
        {initials}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-medium text-ink">{name}</span>
        <span className="block truncate text-[11px] text-faint">
          {role === "AGENT" ? `Doctor · ${company ?? "Consultant"}` : `Patient · ${company ?? ""}`}
        </span>
      </span>
      <IconChevronRight
        size={14}
        className="text-faint transition-transform group-hover:translate-x-0.5"
      />
    </button>
  );
}
