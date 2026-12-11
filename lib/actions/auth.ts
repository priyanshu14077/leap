"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth/server";

export type AuthState = { error: string | null; email: string; name: string };

const SignUp = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});
const SignIn = SignUp.omit({ name: true }).extend({ password: z.string().min(1, "Enter your password.").max(128) });

/** Only same-site relative paths, so `next` can't send people to another origin. */
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/evaluations";
}

function message(e: { message?: string; status?: number } | null | undefined, fallback: string) {
  if (!e) return fallback;
  if (e.status === 401) return "That email and password don't match.";
  if (e.status === 422 || e.status === 409) return e.message || "An account with this email already exists.";
  if (e.status === 429) return "Too many attempts. Wait a minute and try again.";
  return e.message || fallback;
}

export async function signInAction(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const parsed = SignIn.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email, name: "" };
  const { error } = await auth().signIn.email({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { error: message(error, "Couldn't sign you in. Try again."), email, name: "" };
  redirect(safeNext(form.get("next")));
}

export async function signUpAction(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const name = String(form.get("name") ?? "");
  const parsed = SignUp.safeParse({ name, email, password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email, name };
  const { error } = await auth().signUp.email(parsed.data);
  if (error) return { error: message(error, "Couldn't create your account. Try again."), email, name };
  redirect("/profile");
}

export async function signOutAction() {
  await auth().signOut();
  redirect("/auth/sign-in");
}
