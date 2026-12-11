"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/design/motion";
import { decisionFill, type Decision } from "@/lib/eval/decision";

/**
 * "SlidingNumber": each digit is a vertical strip of 0–9 that slides to its value,
 * so the score counts up digit by digit. Under reduced motion the value is shown directly.
 */
export function SlidingNumber({ value, decimals = 1, className }: { value: number; decimals?: number; className?: string }) {
  const reduce = useReducedMotion();
  const text = value.toFixed(decimals);
  return (
    <span className={cn("tabular inline-flex overflow-hidden leading-none", className)} aria-label={text}>
      {text.split("").map((ch, i) =>
        /\d/.test(ch) && !reduce ? (
          <Digit key={i} digit={Number(ch)} delay={i * 0.06} />
        ) : (
          <span key={i} aria-hidden>
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

function Digit({ digit, delay }: { digit: number; delay: number }) {
  return (
    <span aria-hidden className="relative inline-block h-[1em] w-[1ch] overflow-hidden">
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={{ y: "0em" }}
        animate={{ y: `${-digit}em` }}
        transition={{ ...spring, delay }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="block h-[1em] leading-none">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** 120px semicircle: hairline track, decision-coloured fill proportional to total / 5. */
export function ScoreGauge({ total, decision }: { total: number; decision: Decision }) {
  const reduce = useReducedMotion();
  const r = 52;
  const len = Math.PI * r;
  const frac = Math.max(0, Math.min(1, total / 5));
  const d = `M 8 60 A ${r} ${r} 0 0 1 112 60`;
  return (
    <div className="relative h-[92px] w-[120px]" role="img" aria-label={`Score ${total.toFixed(1)} out of 5, ${decision}`}>
      <svg viewBox="0 0 120 64" className="absolute inset-x-0 top-0 w-[120px]" aria-hidden>
        <path d={d} fill="none" stroke="var(--hairline-strong)" strokeWidth="6" strokeLinecap="round" />
        <motion.path
          d={d}
          fill="none"
          stroke={decisionFill[decision]}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={len}
          initial={{ strokeDashoffset: reduce ? len * (1 - frac) : len }}
          animate={{ strokeDashoffset: len * (1 - frac) }}
          transition={reduce ? { duration: 0 } : { duration: 0.3, ease: "easeOut" }}
        />
      </svg>
      {/* Sized to sit inside the arc: 40px mono digits span ~72px of the 98px inner width. */}
      <div className="absolute inset-x-0 top-[24px] flex flex-col items-center">
        <SlidingNumber value={total} className="text-[40px] leading-[42px] font-medium tracking-[-0.02em] text-ink" />
        <span className="text-meta text-ink-muted">/ 5</span>
      </div>
    </div>
  );
}
