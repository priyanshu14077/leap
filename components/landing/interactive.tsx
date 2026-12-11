"use client";

import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { fade, spring } from "@/lib/design/motion";
import { ButtonGroup, PhotoFrame } from "./primitives";

/* ───────────── Use-case tabs ───────────── */

export type UseCase = { key: string; label: string; title: string; photo: string; mock: ReactNode };

export function UseCaseTabs({ cases }: { cases: UseCase[] }) {
  const [active, setActive] = useState(cases[0].key);
  const id = useId();
  const current = cases.find((c) => c.key === active) ?? cases[0];
  return (
    <div className="flex flex-col gap-10">
      <div role="tablist" aria-label="Use cases" className="flex gap-1 overflow-x-auto border-b border-hairline">
        {cases.map((c) => {
          const on = c.key === active;
          return (
            <button
              key={c.key}
              role="tab"
              id={`${id}-tab-${c.key}`}
              aria-selected={on}
              aria-controls={`${id}-panel`}
              onClick={() => setActive(c.key)}
              className={cn(
                "relative shrink-0 px-4 pb-3 font-mono text-[13px] font-medium whitespace-nowrap transition-colors duration-[120ms]",
                on ? "text-ink" : "text-ink-muted hover:text-ink",
              )}
            >
              {c.label}
              {on && <motion.span layoutId={`${id}-bar`} transition={spring} className="absolute inset-x-0 -bottom-px h-0.5 bg-accent-strong" />}
            </button>
          );
        })}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${current.key}`} className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={current.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
            <PhotoFrame src={current.photo} tall>
              {current.mock}
            </PhotoFrame>
          </motion.div>
        </AnimatePresence>
        <div className="flex flex-col items-start gap-5">
          <span className="font-mono text-[13px] text-ink-muted">{current.label}</span>
          <p className="max-w-md text-[24px] leading-[32px] text-ink">{current.title}</p>
          <ButtonGroup items={[{ label: "Open the console", href: "/evaluations", primary: true }]} />
        </div>
      </div>
    </div>
  );
}

/* ───────────── How-it-works stepper ───────────── */

export type Step = { title: string; body: string; icon: ReactNode; mock: ReactNode; photo: string };

export function Stepper({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const step = steps[active];
  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={active} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
          <PhotoFrame src={step.photo} tall>
            {step.mock}
          </PhotoFrame>
        </motion.div>
      </AnimatePresence>
      <ol className="flex flex-col gap-2 lg:pl-16">
        {steps.map((s, i) => {
          const on = i === active;
          return (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={on ? "step" : undefined}
                className="relative flex w-full flex-col gap-2 py-3 pl-8 text-left"
              >
                <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-hairline-strong" />
                {on && <motion.span layoutId="step-bar" transition={spring} aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-accent-strong" />}
                <span className={cn("flex items-center gap-3 font-mono text-[17px] font-semibold", on ? "text-ink" : "text-ink-muted")}>
                  <span aria-hidden className="[&>svg]:size-5">
                    {s.icon}
                  </span>
                  {i + 1} — {s.title}
                </span>
                <span className={cn("max-w-sm text-body", on ? "text-ink-muted" : "text-ink-muted/70")}>{s.body}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ───────────── FAQ accordion ───────────── */

export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="flex flex-col gap-3">
      {items.map((it, i) => {
        const on = open === i;
        return (
          <div key={it.q} className={cn("rounded-input border bg-surface-raised transition-colors duration-[120ms]", on ? "border-hairline-strong" : "border-hairline")}>
            <h3>
              <button
                type="button"
                id={`${id}-q-${i}`}
                aria-expanded={on}
                aria-controls={`${id}-a-${i}`}
                onClick={() => setOpen(on ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[16px] text-ink"
              >
                {it.q}
                <span
                  aria-hidden
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border transition-colors duration-[120ms]",
                    on ? "border-accent-strong bg-accent-strong text-on-accent" : "border-hairline-strong text-ink-muted",
                  )}
                >
                  {on ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  id={`${id}-a-${i}`}
                  role="region"
                  aria-labelledby={`${id}-q-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={spring}
                  className="overflow-hidden"
                >
                  <div className="mx-6 border-t border-hairline pt-4 pb-5 text-body text-ink-muted">{it.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
