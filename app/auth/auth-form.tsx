"use client";

import Link from "next/link";
import { useActionState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { signInAction, signUpAction, type AuthState } from "@/lib/actions/auth";

export function AuthForm({ mode, next }: { mode: "sign-in" | "sign-up"; next?: string }) {
  const up = mode === "sign-up";
  const [state, action, pending] = useActionState<AuthState, FormData>(up ? signUpAction : signInAction, {
    error: null,
    email: "",
    name: "",
  });

  return (
    <main className="grid min-h-dvh place-items-center bg-surface px-4">
      <div className="w-full max-w-[360px]">
        <Link href="/" className="mb-8 flex items-center gap-2 no-underline">
          <LogoMark className="size-6" />
          <span className="font-serif text-[22px] leading-none text-ink">leap</span>
        </Link>
        <h1 className="font-serif text-[28px] leading-tight text-ink">{up ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1 text-ui text-ink-muted">
          {up ? "Your resume and verdicts stay private to your account." : "Sign in to your console."}
        </p>

        <form action={action} className="mt-6 flex flex-col gap-3" noValidate>
          {next && <input type="hidden" name="next" value={next} />}
          {up && (
            <Field label="Name">
              {(a) => <Input {...a} name="name" autoComplete="name" defaultValue={state.name} required />}
            </Field>
          )}
          <Field label="Email">
            {(a) => <Input {...a} name="email" type="email" autoComplete="email" defaultValue={state.email} required />}
          </Field>
          <Field label="Password" hint={up ? "At least 8 characters." : undefined}>
            {(a) => (
              <Input {...a} name="password" type="password" autoComplete={up ? "new-password" : "current-password"} minLength={up ? 8 : undefined} required />
            )}
          </Field>
          {state.error && (
            <p role="alert" className="rounded-input border border-terracotta/30 bg-terracotta/10 px-3 py-2 text-[13px] text-terracotta-ink">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending} className="mt-1 w-full">
            {pending ? (up ? "Creating account…" : "Signing in…") : up ? "Create account" : "Sign in"}
          </Button>
        </form>

        <p className="mt-5 text-[13px] text-ink-muted">
          {up ? "Already have an account? " : "New to Leap? "}
          <Link href={up ? "/auth/sign-in" : "/auth/sign-up"} className="text-ink">
            {up ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}
