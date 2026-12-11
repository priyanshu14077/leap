"use client";

import { motion, useReducedMotion } from "motion/react";
import { decisionFill, type Decision } from "@/lib/eval/decision";
import { ScoreGauge } from "./score-gauge";
import { StatusPill } from "./status-pill";

export type DimensionKey = "cv_match" | "target_fit" | "level_fit" | "logistics" | "compensation" | "legitimacy";

export const DIMENSIONS: { key: DimensionKey; label: string; weight: number }[] = [
  { key: "cv_match", label: "CV match", weight: 0.35 },
  { key: "target_fit", label: "Target fit", weight: 0.2 },
  { key: "level_fit", label: "Level fit", weight: 0.15 },
  { key: "logistics", label: "Logistics", weight: 0.1 },
  { key: "compensation", label: "Compensation", weight: 0.1 },
  { key: "legitimacy", label: "Legitimacy", weight: 0.1 },
];

export type VerdictCardProps = {
  total: number;
  decision: Decision;
  verdict: string;
  scores: Record<DimensionKey, number>;
  caps: { rule: string; reason: string }[];
  injectionFlags: string[];
};

export function VerdictCard({ total, decision, verdict, scores, caps, injectionFlags }: VerdictCardProps) {
  return (
    <article className="overflow-hidden rounded-card border border-hairline bg-surface-raised">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start">
        <ScoreGauge total={total} decision={decision} />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <StatusPill kind={decision} />
          <p className="font-serif text-title text-ink">{verdict}</p>
          {caps.length > 0 && (
            <ul className="flex flex-col gap-0.5">
              {caps.map((c) => (
                <li key={c.rule} className="text-meta text-ochre-ink">
                  Capped: {c.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-hairline px-5 py-4 sm:grid-cols-2">
        {DIMENSIONS.map((d) => (
          <DimensionBar key={d.key} label={d.label} weight={d.weight} value={scores[d.key]} fill={decisionFill[decision]} />
        ))}
      </dl>

      {injectionFlags.length > 0 && (
        <div className="border-t border-hairline bg-terracotta-tint px-5 py-3" role="note">
          <p className="text-meta font-semibold text-terracotta-ink">
            Instructions found inside the posting were ignored and count against legitimacy
          </p>
          <ul className="mt-1 list-disc pl-4 text-meta text-terracotta-ink">
            {injectionFlags.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function DimensionBar({ label, weight, value, fill }: { label: string; weight: number; value: number; fill: string }) {
  const reduce = useReducedMotion();
  const pct = `${(Math.max(1, Math.min(5, value)) / 5) * 100}%`;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <dt className="text-meta text-ink-muted">
          {label} <span className="tabular">×{weight.toFixed(2)}</span>
        </dt>
        <dd className="tabular text-score text-ink">{value.toFixed(1)}</dd>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-hairline" aria-hidden>
        <motion.div
          className="h-full rounded-full"
          style={{ background: fill }}
          initial={{ width: reduce ? pct : 0 }}
          animate={{ width: pct }}
          transition={reduce ? { duration: 0 } : { duration: 0.3, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
