import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/dal";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getUser()) redirect("/evaluations");
  const { next } = await searchParams;
  return <AuthForm mode="sign-in" next={next} />;
}
