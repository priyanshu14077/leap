import { cn } from "@/lib/cn";
import type { Decision, RowStatus } from "@/lib/eval/decision";

export type PillKind = Decision | RowStatus;

const styles: Record<PillKind, { label: string; pill: string; dot: string; pulse?: boolean }> = {
  // Strong apply is the one filled pill; it uses --accent-strong so its text passes AA.
  "Strong apply": { label: "Strong apply", pill: "bg-accent-strong text-on-accent", dot: "bg-on-accent" },
  Apply: { label: "Apply", pill: "bg-accent-tint text-accent-strong", dot: "bg-accent" },
  Consider: { label: "Consider", pill: "bg-ochre-tint text-ochre-ink", dot: "bg-ochre" },
  Skip: { label: "Skip", pill: "bg-terracotta-tint text-terracotta-ink", dot: "bg-terracotta" },
  queued: { label: "Queued", pill: "bg-surface text-ink-muted border border-hairline", dot: "bg-ink-muted" },
  evaluating: { label: "Evaluating", pill: "bg-accent-tint text-accent-strong", dot: "bg-accent", pulse: true },
  done: { label: "Done", pill: "bg-accent-tint text-accent-strong", dot: "bg-accent" },
  needs_input: { label: "Needs input", pill: "bg-ochre-tint text-ochre-ink", dot: "bg-ochre" },
  failed: { label: "Failed", pill: "bg-terracotta-tint text-terracotta-ink", dot: "bg-terracotta" },
};

export function StatusPill({ kind, className }: { kind: PillKind; className?: string }) {
  const s = styles[kind];
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-pill px-2 text-meta font-semibold whitespace-nowrap",
        s.pill,
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", s.dot, s.pulse && "animate-pulse-dot")} />
      {s.label}
    </span>
  );
}
