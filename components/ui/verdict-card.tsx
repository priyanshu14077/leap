"use client";

import { motion, useReducedMotion } from "motion/react";
import { decisionFill, type Decision } from "@/lib/eval/decision";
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
      <div className="flex flex-col gap-3 px-5 pt-4 pb-4">
        <div className="flex items-center gap-3">
          <span className="text-[28px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums" aria-label={`Score ${total.toFixed(1)} out of 5`}>
            {total.toFixed(1)}
            <span className="ml-1 text-[13px] font-normal tracking-normal text-ink-muted">/ 5</span>
          </span>
          <StatusPill kind={decision} />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <p className="text-[14px] leading-[21px] text-ink">{verdict}</p>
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

      <dl className="grid grid-cols-1 gap-x-8 gap-y-2.5 border-t border-hairline px-5 py-4 sm:grid-cols-3">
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
          {label} <span className="tabular-nums opacity-70">×{weight.toFixed(2)}</span>
        </dt>
        <dd className="text-[13px] font-medium text-ink tabular-nums">{value.toFixed(1)}</dd>
      </div>
      <div className="h-[3px] overflow-hidden rounded-full bg-hairline" aria-hidden>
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
