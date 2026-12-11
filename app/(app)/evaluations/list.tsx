"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, Download, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AutoRefresh } from "@/components/console/auto-refresh";
import { PageHeader } from "@/components/console/page-header";
import { isTyping, useConsole } from "@/components/console/shell";
import { KIND_LABEL, StatusIcon, rowKind, type StatusKind } from "@/components/console/status-icon";
import { useToast } from "@/components/ui/toast";
import { deleteEvaluations, retryEvaluations } from "@/lib/actions/evaluations";
import { cn } from "@/lib/cn";
import type { EvaluationRow } from "@/lib/data";
import { fade, spring } from "@/lib/design/motion";
import type { View } from "./page";

const GROUP_ORDER: StatusKind[] = ["evaluating", "queued", "needs_input", "failed", "Strong apply", "Apply", "Consider", "Skip"];
const VIEW_KINDS: Record<View, StatusKind[]> = {
  all: GROUP_ORDER,
  active: ["evaluating", "queued", "needs_input", "failed"],
  strong: ["Strong apply"],
  apply: ["Apply"],
  consider: ["Consider"],
  skip: ["Skip"],
};
const VIEW_TITLE: Record<View, string> = { all: "All evaluations", active: "In progress", strong: "Strong apply", apply: "Apply", consider: "Consider", skip: "Skip" };

const scoreTone = (t: number) => (t >= 4 ? "text-accent-strong" : t >= 3 ? "text-ochre-ink" : "text-terracotta-ink");
const shortDate = (d: Date) => new Date(d).toLocaleDateString("en", { month: "short", day: "numeric" });

type Setup = { resume: boolean; profile: boolean; targets: boolean; claude: boolean };

export function EvaluationList({ rows, view, setup }: { rows: EvaluationRow[]; view: View; setup: Setup }) {
  const router = useRouter();
  const toast = useToast();
  const { newEvaluation } = useConsole();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<StatusKind>>(new Set());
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
      VIEW_KINDS[view]
        .map((k) => ({ kind: k, rows: filtered.filter((r) => rowKind(r) === k).sort((a, b) => (b.total ?? 0) - (a.total ?? 0) || b.number - a.number) }))
        .filter((g) => g.rows.length > 0),
    [filtered, view],
  );
  const visible = useMemo(() => groups.flatMap((g) => (collapsed.has(g.kind) ? [] : g.rows)), [groups, collapsed]);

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
            <span className="text-ink-muted">Evaluations</span>
            <ChevronRight aria-hidden className="size-3.5 text-ink-muted" />
            <span>{VIEW_TITLE[view]}</span>
            <span className="tabular text-[12px] font-normal text-ink-muted">{filtered.length}</span>
          </>
        }
        actions={
          <>
            <label className="hidden h-7 items-center gap-1.5 rounded-input border border-hairline px-2 focus-within:border-hairline-strong sm:flex">
              <Search aria-hidden className="size-3.5 text-ink-muted" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && (e.currentTarget.blur(), setQuery(""))}
                placeholder="Filter…"
                aria-label="Filter evaluations"
                className="w-36 bg-transparent text-[12px] text-ink outline-none placeholder:text-ink-muted"
              />
              <kbd className="tabular text-[10px] text-ink-muted">F</kbd>
            </label>
            <a href="/api/export" className="grid size-7 place-items-center rounded-input text-ink-muted hover:bg-surface hover:text-ink" title="Export .xlsx" aria-label="Export .xlsx">
              <Download className="size-3.5" />
            </a>
            <button type="button" onClick={() => newEvaluation()} className="flex h-7 items-center gap-1.5 rounded-input bg-accent-strong px-2.5 text-[12px] font-medium text-on-accent hover:bg-accent-deep">
              <Plus className="size-3.5" /> New <kbd className="tabular rounded-[3px] bg-on-accent/15 px-1 text-[10px]">C</kbd>
            </button>
          </>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <Onboarding setup={setup} onNew={() => newEvaluation()} />
        ) : groups.length === 0 ? (
          <p className="px-6 py-16 text-center text-ui text-ink-muted">{query ? "Nothing matches that filter." : "Nothing in this view yet."}</p>
        ) : (
          <div role="grid" aria-label="Evaluations">
            {groups.map((g) => (
              <section key={g.kind}>
                <button
                  type="button"
                  onClick={() => setCollapsed((s) => toggle(s, g.kind))}
                  className="sticky top-0 z-10 flex h-9 w-full items-center gap-2 border-b border-hairline bg-surface px-4 text-left"
                  aria-expanded={!collapsed.has(g.kind)}
                >
                  <ChevronRight aria-hidden className={cn("size-3 text-ink-muted transition-transform duration-[120ms]", !collapsed.has(g.kind) && "rotate-90")} />
                  <StatusIcon kind={g.kind} />
                  <span className="text-[13px] font-medium text-ink">{KIND_LABEL[g.kind]}</span>
                  <span className="tabular text-[12px] text-ink-muted">{g.rows.length}</span>
                </button>
                {!collapsed.has(g.kind) &&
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
      className={cn("group relative flex h-10 items-center border-b border-hairline transition-colors duration-[80ms]", selected ? "bg-accent-tint" : active ? "bg-surface" : "hover:bg-surface")}
    >
      {active && <motion.span layoutId="row-bar" transition={spring} aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-accent-strong" />}
      <span className="flex w-9 shrink-0 justify-center">
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          aria-label={`Select ${title}`}
          className={cn("size-3.5 accent-[var(--accent-strong)]", selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
        />
      </span>
      <Link href={`/evaluations/${r.id}`} className="flex h-full min-w-0 flex-1 items-center gap-3 pr-4 no-underline">
        <span className="tabular hidden w-16 shrink-0 text-[12px] text-ink-muted sm:block">LEAP-{r.number}</span>
        <StatusIcon kind={kind} />
        <span className="min-w-0 truncate text-[13px] font-medium text-ink">{title}</span>
        {r.company && <span className="hidden min-w-0 shrink truncate text-[13px] text-ink-muted sm:block">{r.company}</span>}
        <span className="ml-auto flex shrink-0 items-center gap-3">
          {r.status === "needs_input" && <span className="rounded-pill bg-ochre-tint px-1.5 py-0.5 text-[11px] font-medium text-ochre-ink">Needs JD</span>}
          {r.status === "failed" && <span className="max-w-48 truncate text-[12px] text-terracotta-ink">{r.error}</span>}
          {r.location && <span className="hidden max-w-40 truncate rounded-pill border border-hairline px-1.5 py-0.5 text-[11px] text-ink-muted md:block">{r.location}</span>}
          <span className={cn("tabular w-8 text-right text-[13px] font-medium", r.total != null ? scoreTone(r.total) : "text-ink-muted")}>{r.total != null ? r.total.toFixed(1) : "—"}</span>
          <span className="tabular hidden w-12 text-right text-[12px] text-ink-muted sm:block">{shortDate(r.evaluatedAt ?? r.createdAt)}</span>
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
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade} className="mx-auto flex max-w-lg flex-col gap-6 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[32px] leading-[38px] text-ink">{ready ? "Ready for your first posting." : "Four steps to your first verdict."}</h1>
        <p className="text-body text-ink-muted">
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
