"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, Download, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AutoRefresh } from "@/components/console/auto-refresh";
import { PageHeader } from "@/components/console/page-header";
import { isTyping, useConsole } from "@/components/console/shell";
import { StatusIcon, rowKind, type StatusKind } from "@/components/console/status-icon";
import { useToast } from "@/components/ui/toast";
import { deleteEvaluations, retryEvaluations } from "@/lib/actions/evaluations";
import { cn } from "@/lib/cn";
import type { EvaluationRow } from "@/lib/data";
import { fade, spring } from "@/lib/design/motion";
import type { View } from "./page";

const VERDICTS: StatusKind[] = ["Strong apply", "Apply", "Consider", "Skip"];
/** Three calm buckets instead of one header per state: the status icon on each row carries the rest. */
const BUCKETS: { key: string; label: string; icon: StatusKind; kinds: StatusKind[] }[] = [
  { key: "attention", label: "Needs attention", icon: "needs_input", kinds: ["needs_input", "failed"] },
  { key: "progress", label: "In progress", icon: "evaluating", kinds: ["evaluating", "queued"] },
  { key: "done", label: "Evaluated", icon: "Strong apply", kinds: VERDICTS },
];
const VIEW_KINDS: Record<View, StatusKind[]> = {
  all: [...VERDICTS, "evaluating", "queued", "needs_input", "failed"],
  attention: ["needs_input", "failed"],
  active: ["evaluating", "queued", "needs_input", "failed"],
  strong: ["Strong apply"],
  apply: ["Apply"],
  consider: ["Consider"],
  skip: ["Skip"],
};
const VIEW_TITLE: Record<View, string> = { all: "All", attention: "Needs attention", active: "In progress", strong: "Strong apply", apply: "Apply", consider: "Consider", skip: "Skip" };
const TABS: View[] = ["all", "strong", "apply", "consider", "skip"];

const scoreTone = (t: number) => (t >= 4 ? "text-accent-strong" : t >= 3 ? "text-ochre-ink" : "text-terracotta-ink");
const shortDate = (d: Date) => new Date(d).toLocaleDateString("en", { month: "short", day: "numeric" });

type Setup = { resume: boolean; profile: boolean; targets: boolean; claude: boolean };

export function EvaluationList({ rows, view, setup }: { rows: EvaluationRow[]; view: View; setup: Setup }) {
  const router = useRouter();
  const toast = useToast();
  const { newEvaluation } = useConsole();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const kinds = new Set(VIEW_KINDS[view]);
    return rows.filter((r) => kinds.has(rowKind(r)) && (!q || `${r.role} ${r.company} ${r.location} leap-${r.number}`.toLowerCase().includes(q)));
  }, [rows, view, query]);

  const groups = useMemo(
    () =>
      BUCKETS.map((b) => ({
        ...b,
        rows: filtered.filter((r) => b.kinds.includes(rowKind(r))).sort((a, b2) => (b2.total ?? 0) - (a.total ?? 0) || b2.number - a.number),
      })).filter((g) => g.rows.length > 0),
    [filtered],
  );
  const showHeaders = groups.length > 1;
  const visible = useMemo(() => groups.flatMap((g) => (collapsed.has(g.key) ? [] : g.rows)), [groups, collapsed]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const idx = visible.findIndex((r) => r.id === cursor);
      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setCursor(visible[Math.min(visible.length - 1, idx + 1)]?.id ?? null);
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setCursor(visible[Math.max(0, idx - 1)]?.id ?? visible[0]?.id ?? null);
      } else if (e.key === "Enter" && cursor) {
        router.push(`/evaluations/${cursor}`);
      } else if (e.key === "x" && cursor) {
        setSelected((s) => toggle(s, cursor));
      } else if (e.key === "f") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        setSelected(new Set());
        setCursor(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, cursor, router]);

  const busy = rows.some((r) => r.status === "queued" || r.status === "evaluating");
  const ids = [...selected];

  return (
    <>
      <AutoRefresh active={busy} />
      <PageHeader
        title={
          <>
            <span>Evaluations</span>
            {!TABS.includes(view) && (
              <>
                <ChevronRight aria-hidden className="size-3.5 text-ink-muted" />
                <span>{VIEW_TITLE[view]}</span>
              </>
            )}
          </>
        }
        actions={
          <>
            <label className="hidden h-7 items-center gap-1.5 rounded-input px-2 text-ink-muted focus-within:bg-surface hover:bg-surface sm:flex">
              <Search aria-hidden className="size-3.5" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && (e.currentTarget.blur(), setQuery(""))}
                placeholder="Filter"
                aria-label="Filter evaluations"
                className="w-28 bg-transparent text-[12px] text-ink outline-none placeholder:text-ink-muted"
              />
            </label>
            <a href="/api/export" className="grid size-7 place-items-center rounded-input text-ink-muted hover:bg-surface hover:text-ink" title="Export .xlsx" aria-label="Export .xlsx">
              <Download className="size-3.5" />
            </a>
            <button type="button" onClick={() => newEvaluation()} className="flex h-7 items-center gap-1.5 rounded-input bg-accent-strong px-2.5 text-[12px] font-medium text-on-accent hover:bg-accent-deep" title="New evaluation  C">
              <Plus className="size-3.5" /> <span className="hidden sm:inline">New evaluation</span>
            </button>
          </>
        }
      >
        {TABS.includes(view) && <ViewTabs view={view} className="hidden md:flex" />}
      </PageHeader>
      {TABS.includes(view) && <ViewTabs view={view} className="flex shrink-0 border-b border-hairline px-3 py-1.5 md:hidden" />}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <Onboarding setup={setup} onNew={() => newEvaluation()} />
        ) : groups.length === 0 ? (
          <p className="px-6 py-16 text-center text-ui text-ink-muted">{query ? "Nothing matches that filter." : "Nothing in this view yet."}</p>
        ) : (
          <div role="grid" aria-label="Evaluations">
            {groups.map((g) => (
              <section key={g.key}>
                {showHeaders && (
                  <button
                    type="button"
                    onClick={() => setCollapsed((s) => toggle(s, g.key))}
                    className="sticky top-0 z-10 flex h-8 w-full items-center gap-2 bg-surface px-4 text-left"
                    aria-expanded={!collapsed.has(g.key)}
                  >
                    <ChevronRight aria-hidden className={cn("size-3 text-ink-muted transition-transform duration-[120ms]", !collapsed.has(g.key) && "rotate-90")} />
                    <StatusIcon kind={g.icon} className="animate-none" />
                    <span className="text-[12px] font-medium text-ink">{g.label}</span>
                    <span className="text-[12px] text-ink-muted tabular-nums">{g.rows.length}</span>
                  </button>
                )}
                {!collapsed.has(g.key) &&
                  g.rows.map((r) => (
                    <Row
                      key={r.id}
                      row={r}
                      active={cursor === r.id}
                      selected={selected.has(r.id)}
                      onSelect={() => setSelected((s) => toggle(s, r.id))}
                      onHover={() => setCursor(r.id)}
                    />
                  ))}
              </section>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {ids.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={spring}
            className="pointer-events-auto fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-card border border-hairline bg-surface-raised p-1 text-[13px] shadow-overlay"
          >
            <span className="px-2.5 text-ink">
              <span className="tabular">{ids.length}</span> selected
            </span>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await retryEvaluations(ids);
                  toast(r.ok ? "Re-queued." : r.error, r.ok ? "neutral" : "error");
                  setSelected(new Set());
                })
              }
              className="flex h-7 items-center gap-1.5 rounded-input px-2.5 text-ink hover:bg-surface"
            >
              <RotateCcw className="size-3.5" /> Re-run
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await deleteEvaluations(ids);
                  toast(`Deleted ${ids.length}.`);
                  setSelected(new Set());
                })
              }
              className="flex h-7 items-center gap-1.5 rounded-input px-2.5 text-terracotta-ink hover:bg-terracotta-tint"
            >
              <Trash2 className="size-3.5" /> Delete
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="grid size-7 place-items-center rounded-input text-ink-muted hover:bg-surface" aria-label="Clear selection">
              <X className="size-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function ViewTabs({ view, className }: { view: View; className?: string }) {
  return (
    <nav aria-label="Views" className={cn("min-w-0 items-center gap-1 overflow-x-auto", className)}>
      {TABS.map((t) => (
        <Link
          key={t}
          href={t === "all" ? "/evaluations" : `/evaluations?view=${t}`}
          aria-current={view === t ? "page" : undefined}
          className={cn(
            "flex h-6 shrink-0 items-center gap-1.5 rounded-input px-2 text-[12px] whitespace-nowrap no-underline transition-colors duration-[100ms]",
            view === t ? "bg-surface text-ink shadow-[0_0_0_1px_var(--hairline-strong)]" : "text-ink-muted hover:bg-surface hover:text-ink",
          )}
        >
          {t !== "all" && <StatusIcon kind={VIEW_KINDS[t][0]} className="size-3" />}
          {VIEW_TITLE[t]}
        </Link>
      ))}
    </nav>
  );
}

function toggle<T>(s: Set<T>, v: T) {
  const n = new Set(s);
  if (n.has(v)) n.delete(v);
  else n.add(v);
  return n;
}

function Row({ row: r, active, selected, onSelect, onHover }: { row: EvaluationRow; active: boolean; selected: boolean; onSelect: () => void; onHover: () => void }) {
  const kind = rowKind(r);
  const title = r.role || (r.status === "done" ? "Untitled role" : "Reading posting…");
  return (
    <div
      role="row"
      onMouseEnter={onHover}
      className={cn("group relative flex h-9 items-center transition-colors duration-[60ms]", selected ? "bg-accent-tint" : active ? "bg-surface" : "hover:bg-surface")}
    >
      <span className="flex w-8 shrink-0 justify-center">
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          aria-label={`Select ${title}`}
          className={cn("size-3.5 accent-[var(--accent-strong)]", selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
        />
      </span>
      <Link href={`/evaluations/${r.id}`} className="flex h-full min-w-0 flex-1 items-center gap-2.5 pr-4 no-underline">
        <span className="hidden w-14 shrink-0 text-[12px] text-ink-muted tabular-nums sm:block">LEAP-{r.number}</span>
        <StatusIcon kind={kind} />
        <span className="min-w-0 truncate text-[13px] text-ink">{title}</span>
        {r.company && <span className="hidden min-w-0 shrink truncate text-[13px] text-ink-muted sm:block">{r.company}</span>}
        <span className="ml-auto flex shrink-0 items-center gap-4 text-[12px]">
          {r.status === "needs_input" && <span className="hidden text-ochre-ink sm:inline">Needs job description</span>}
          {r.status === "failed" && (
            <span className="hidden text-terracotta-ink sm:inline" title={r.error ?? undefined}>
              Failed
            </span>
          )}
          {r.location && <span className="hidden max-w-40 truncate text-ink-muted lg:block">{r.location}</span>}
          <span className={cn("w-7 text-right font-medium tabular-nums", r.total != null ? scoreTone(r.total) : "text-ink-muted")}>{r.total != null ? r.total.toFixed(1) : ""}</span>
          <span className="hidden w-14 text-right whitespace-nowrap text-ink-muted tabular-nums sm:block">{shortDate(r.evaluatedAt ?? r.createdAt)}</span>
        </span>
      </Link>
    </div>
  );
}

function Onboarding({ setup, onNew }: { setup: Setup; onNew: () => void }) {
  const steps = [
    { done: setup.resume, title: "Upload your resume", body: "A PDF up to 6 pages. Leap drafts a profile from it.", href: "/profile" },
    { done: setup.profile, title: "Confirm your profile", body: "Check every field. Only the confirmed profile is ever used.", href: "/profile" },
    { done: setup.targets, title: "Set your targets", body: "Roles, level, locations, pay and deal-breakers.", href: "/profile#targets" },
    { done: setup.claude, title: "Connect Claude", body: "Add ANTHROPIC_API_KEY to .env.local and restart.", href: "/settings" },
  ];
  const ready = steps.every((s) => s.done);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade} className="mx-auto flex max-w-md flex-col gap-5 px-6 py-20">
      <div className="flex flex-col gap-2">
        <h1 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-ink">{ready ? "Ready for your first posting." : "Four steps to your first verdict."}</h1>
        <p className="text-[13px] text-ink-muted">
          {ready ? "Paste a job description or upload a spreadsheet of postings." : "Leap scores postings against what your resume actually says, so it starts with you."}
        </p>
      </div>
      <ol className="flex flex-col overflow-hidden rounded-card border border-hairline">
        {steps.map((s, i) => (
          <li key={s.title} className="border-b border-hairline last:border-0">
            <Link href={s.href} className="flex items-start gap-3 px-4 py-3 no-underline hover:bg-surface">
              <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold", s.done ? "bg-accent-strong text-on-accent" : "border border-hairline-strong text-ink-muted")}>
                {s.done ? "✓" : i + 1}
              </span>
              <span className="flex flex-col">
                <span className={cn("text-[14px] font-medium", s.done ? "text-ink-muted line-through decoration-hairline-strong" : "text-ink")}>{s.title}</span>
                <span className="text-[13px] text-ink-muted">{s.body}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <button type="button" onClick={onNew} className="flex h-9 items-center gap-2 rounded-button bg-accent-strong px-4 text-ui font-medium text-on-accent hover:bg-accent-deep">
          <Plus className="size-4" /> New evaluation
        </button>
        <span className="flex items-center text-meta text-ink-muted">
          or press <kbd className="tabular mx-1 rounded-[3px] border border-hairline px-1">C</kbd> anywhere
        </span>
      </div>
    </motion.div>
  );
}
