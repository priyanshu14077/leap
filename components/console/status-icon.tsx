import type { Decision, RowStatus } from "@/lib/eval/decision";
import { cn } from "@/lib/cn";

export type StatusKind = Decision | Exclude<RowStatus, "done">;

/**
 * 14px state glyphs in the spirit of an issue tracker: the ring fills as the verdict improves.
 * Colours come from tokens only.
 */
export function StatusIcon({ kind, className }: { kind: StatusKind; className?: string }) {
  const cls = cn("size-3.5 shrink-0", className);
  switch (kind) {
    case "Strong apply":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="6" fill="var(--accent-strong)" />
          <path d="M4.3 7.2 6.2 9 9.8 5.2" fill="none" stroke="var(--on-accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Apply":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="var(--accent-strong)" strokeWidth="1.5" />
          <path d="M7 7V3.2A3.8 3.8 0 1 1 3.2 7Z" fill="var(--accent-strong)" />
        </svg>
      );
    case "Consider":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="var(--ochre)" strokeWidth="1.5" />
          <path d="M7 3.2A3.8 3.8 0 0 1 7 10.8Z" fill="var(--ochre)" />
        </svg>
      );
    case "Skip":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="6" fill="var(--terracotta)" />
          <path d="M5 5 9 9M9 5 5 9" stroke="var(--on-accent)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "queued":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="var(--ink-muted)" strokeWidth="1.5" strokeDasharray="2 2.2" />
        </svg>
      );
    case "evaluating":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cn(cls, "animate-spin [animation-duration:1.4s] motion-reduce:animate-none")}>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="var(--hairline-strong)" strokeWidth="1.5" />
          <path d="M7 1.25A5.75 5.75 0 0 1 12.75 7" fill="none" stroke="var(--accent-strong)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "needs_input":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="5.75" fill="none" stroke="var(--ochre)" strokeWidth="1.5" />
          <path d="M7 4v3.6" stroke="var(--ochre-ink)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="7" cy="9.9" r="0.85" fill="var(--ochre-ink)" />
        </svg>
      );
    case "failed":
      return (
        <svg viewBox="0 0 14 14" aria-hidden className={cls}>
          <circle cx="7" cy="7" r="6" fill="var(--terracotta-tint)" stroke="var(--terracotta)" strokeWidth="1.2" />
          <path d="M7 4v3.6" stroke="var(--terracotta-ink)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="7" cy="9.9" r="0.85" fill="var(--terracotta-ink)" />
        </svg>
      );
  }
}

export function rowKind(r: { status: RowStatus; decision: Decision | null }): StatusKind {
  if (r.status === "done" && r.decision) return r.decision;
  return r.status === "done" ? "queued" : r.status;
}

export const KIND_LABEL: Record<StatusKind, string> = {
  "Strong apply": "Strong apply",
  Apply: "Apply",
  Consider: "Consider",
  Skip: "Skip",
  queued: "Queued",
  evaluating: "Evaluating",
  needs_input: "Needs input",
  failed: "Failed",
};
