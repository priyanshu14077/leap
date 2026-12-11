"use client";

import { Download } from "lucide-react";
import { useActionState } from "react";
import { Panel } from "@/components/console/form-bits";
import { PageHeader } from "@/components/console/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { deleteMyData } from "@/lib/actions/account";
import { cn } from "@/lib/cn";

const SHORTCUTS: [string, string][] = [
  ["C", "New evaluation"],
  ["⌘K or /", "Command palette"],
  ["J / K", "Move down / up"],
  ["Enter", "Open"],
  ["X", "Select row"],
  ["F", "Filter the list"],
  ["Esc", "Close / clear"],
  ["G then E · R · P · S", "Go to Evaluations · Related · Profile · Settings"],
  ["⌘↵", "Submit the composer"],
];

export function SettingsView({ usage, env, hasAccount }: { usage: { label: string; used: number; limit: number }[]; env: { label: string; value: string; ok: boolean }[]; hasAccount: boolean }) {
  const [state, action, pending] = useActionState(deleteMyData, {});
  return (
    <>
      <PageHeader title="Settings" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[680px] flex-col gap-10 px-5 py-8 sm:px-8">
          <Panel title="Usage today" description="Daily limits keep a runaway batch from running up the bill. They reset at 00:00 UTC.">
            <div className="flex flex-col divide-y divide-hairline">
              {usage.map((u) => {
                const pct = Math.min(100, (u.used / u.limit) * 100);
                return (
                  <div key={u.label} className="grid grid-cols-[150px_1fr_64px] items-center gap-4 px-4 py-3 text-[13px]">
                    <span className="text-ink">{u.label}</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-hairline">
                      <span className={cn("block h-full rounded-full", pct >= 90 ? "bg-terracotta" : "bg-accent")} style={{ width: `${pct}%` }} />
                    </span>
                    <span className="tabular text-right text-ink-muted">
                      {u.used} / {u.limit}
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="Environment" description="Set these in .env.local (locally) or as Vercel environment variables.">
            <dl className="flex flex-col divide-y divide-hairline">
              {env.map((e) => (
                <div key={e.label} className="grid grid-cols-[150px_1fr] items-center gap-4 px-4 py-3 text-[13px]">
                  <dt className="text-ink">{e.label}</dt>
                  <dd className={cn("flex items-center gap-2", e.ok ? "text-ink-muted" : "text-terracotta-ink")}>
                    <span aria-hidden className={cn("size-1.5 rounded-full", e.ok ? "bg-accent" : "bg-terracotta")} />
                    {e.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Keyboard shortcuts">
            <dl className="grid grid-cols-1 divide-y divide-hairline">
              {SHORTCUTS.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5 text-[13px]">
                  <dt className="text-ink">{v}</dt>
                  <dd>
                    <kbd className="tabular rounded-[4px] border border-hairline bg-surface px-1.5 py-0.5 text-[11px] text-ink-muted">{k}</kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Your data">
            <div className="flex flex-col divide-y divide-hairline">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex flex-col">
                  <span className="text-[13px] text-ink">Export evaluations</span>
                  <span className="text-[12px] text-ink-muted">Every evaluation as .xlsx: original columns plus score, decision, verdict and top gap.</span>
                </div>
                <a href="/api/export" className="flex h-7 shrink-0 items-center gap-1.5 rounded-input border border-hairline px-2.5 text-[12px] font-medium text-ink no-underline hover:border-hairline-strong">
                  <Download className="size-3.5" /> Export
                </a>
              </div>
              <form action={action} className="flex flex-col gap-3 px-4 py-4">
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium text-terracotta-ink">Delete my data</span>
                  <span className="text-[12px] text-ink-muted">
                    {hasAccount ? "Deletes your account and" : "Removes"} your resumes, profile, evaluations, chats, watchlist and usage history. This can&rsquo;t be undone.
                  </span>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  {hasAccount && (
                    <Field label="Password">{(a) => <Input {...a} name="password" type="password" autoComplete="current-password" className="h-8 w-48" />}</Field>
                  )}
                  <Field label='Type "delete" to confirm' error={state.error}>
                    {(a) => <Input {...a} name="confirm" autoComplete="off" className="h-8 w-48" />}
                  </Field>
                  <Button type="submit" size="sm" variant="destructive" disabled={pending} className="h-8 rounded-input">
                    {pending ? "Deleting…" : "Delete everything"}
                  </Button>
                </div>
              </form>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
