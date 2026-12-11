import type { Metadata } from "next";
import { claudeStatus } from "@/lib/claude";
import { getProfileState, listEvaluations } from "@/lib/data";
import { ensureQueueRunning } from "@/lib/queue";
import { currentUser } from "@/lib/session";
import { EvaluationList } from "./list";

export const metadata: Metadata = { title: "Evaluations" };

const VIEWS = ["all", "attention", "active", "strong", "apply", "consider", "skip"] as const;
export type View = (typeof VIEWS)[number];

export default async function EvaluationsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await currentUser();
  const { view: raw } = await searchParams;
  const view: View = (VIEWS as readonly string[]).includes(raw ?? "") ? (raw as View) : "all";
  const [rows, profile] = await Promise.all([listEvaluations(user.id), getProfileState(user.id)]);
  await ensureQueueRunning(user.id, rows);
  return (
    <EvaluationList
      rows={rows}
      view={view}
      setup={{ resume: !!profile.resume, profile: !!profile.profile, targets: !!profile.targets, claude: claudeStatus().ready }}
    />
  );
}
