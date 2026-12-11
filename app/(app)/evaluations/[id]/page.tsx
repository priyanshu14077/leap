import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEvaluation, listChat, listEvaluations } from "@/lib/data";
import { ensureQueueRunning } from "@/lib/queue";
import { currentUser } from "@/lib/session";
import { EvaluationDetailView } from "./detail";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const user = await currentUser();
  const ev = await getEvaluation(user.id, (await params).id);
  return { title: ev ? `LEAP-${ev.number} ${ev.role ?? ""}`.trim() : "Not found" };
}

export default async function EvaluationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const { id } = await params;
  const ev = await getEvaluation(user.id, id);
  if (!ev) notFound();
  const [all, chat] = await Promise.all([listEvaluations(user.id), listChat(user.id, id)]);
  await ensureQueueRunning(user.id, [ev]);
  const i = all.findIndex((r) => r.id === id);
  return <EvaluationDetailView ev={ev} chat={chat} prevId={all[i - 1]?.id ?? null} nextId={all[i + 1]?.id ?? null} />;
}
