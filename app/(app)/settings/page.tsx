import type { Metadata } from "next";
import { authEnabled } from "@/lib/auth/server";
import { DAILY_LIMITS, claudeStatus, usedToday } from "@/lib/claude";
import { currentUser } from "@/lib/session";
import { storageKind } from "@/lib/storage";
import { SettingsView } from "./view";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await currentUser();
  const [evaluate, chat, extract] = await Promise.all([usedToday(user.id, "evaluate"), usedToday(user.id, "chat"), usedToday(user.id, "extract")]);
  const claude = claudeStatus();
  return (
    <SettingsView
      hasAccount={authEnabled()}
      usage={[
        { label: "Evaluations", used: evaluate, limit: DAILY_LIMITS.evaluate },
        { label: "Chat messages", used: chat, limit: DAILY_LIMITS.chat },
        { label: "Resume extractions", used: extract, limit: DAILY_LIMITS.extract },
      ]}
      env={[
        { label: "Claude", value: claude.ready ? `Connected · ${claude.model}` : (claude.reason ?? "Not ready"), ok: claude.ready },
        { label: "Database", value: process.env.DATABASE_URL ? "Postgres (DATABASE_URL)" : "Local embedded Postgres (.data/pglite)", ok: true },
        { label: "File storage", value: storageKind() === "neon" ? "Neon Object Storage (private bucket)" : "Local files (.data/blobs)", ok: true },
        { label: "Sign-in", value: authEnabled() ? "Neon Auth" : "Off (single local user)", ok: authEnabled() },
      ]}
    />
  );
}
