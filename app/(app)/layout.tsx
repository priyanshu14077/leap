import { ConsoleShell, type ShellData } from "@/components/console/shell";
import { DAILY_LIMITS, claudeStatus, usedToday } from "@/lib/claude";
import { getProfileState, listEvaluations } from "@/lib/data";
import { authEnabled } from "@/lib/auth/server";
import { currentUser } from "@/lib/session";

/** Server actions here start the evaluation queue in after(); give a batch room to finish. */
export const maxDuration = 300;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const [rows, profile, evaluate, chat] = await Promise.all([
    listEvaluations(user.id),
    getProfileState(user.id),
    usedToday(user.id, "evaluate"),
    usedToday(user.id, "chat"),
  ]);
  const by = (d: string) => rows.filter((r) => r.status === "done" && r.decision === d).length;
  const data: ShellData = {
    counts: {
      all: rows.length,
      active: rows.filter((r) => r.status === "queued" || r.status === "evaluating").length,
      needsInput: rows.filter((r) => r.status === "needs_input").length,
      failed: rows.filter((r) => r.status === "failed").length,
      "Strong apply": by("Strong apply"),
      Apply: by("Apply"),
      Consider: by("Consider"),
      Skip: by("Skip"),
    },
    setup: { resume: !!profile.resume, profile: !!profile.profile, targets: !!profile.targets, claude: claudeStatus().ready },
    usage: { evaluate, evaluateLimit: DAILY_LIMITS.evaluate, chat, chatLimit: DAILY_LIMITS.chat },
    account: authEnabled() ? { name: user.name, email: user.email } : null,
  };
  return <ConsoleShell data={data}>{children}</ConsoleShell>;
}
