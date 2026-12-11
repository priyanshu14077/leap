"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/design/motion";

export type Tab = { key: string; label: string; href?: string; count?: number };

/** View tabs whose underline glides between items with a shared layoutId. */
export function Tabs({ tabs, active, onChange }: { tabs: Tab[]; active: string; onChange?: (key: string) => void }) {
  const id = useId();
  return (
    <nav aria-label="Views" className="flex h-full items-stretch gap-1">
      {tabs.map((t) => {
        const isActive = t.key === active;
        const inner = (
          <>
            {t.label}
            {t.count !== undefined && <span className="tabular text-meta text-ink-muted">{t.count}</span>}
            {isActive && (
              <motion.span layoutId={id} transition={spring} className="absolute inset-x-2 bottom-0 h-0.5 bg-accent" />
            )}
          </>
        );
        const cls = cn(
          "relative flex items-center gap-1.5 px-2 text-ui font-medium no-underline transition-colors duration-[120ms]",
          isActive ? "text-ink" : "text-ink-muted hover:text-ink",
        );
        return t.href ? (
          <Link key={t.key} href={t.href} className={cls} aria-current={isActive ? "page" : undefined}>
            {inner}
          </Link>
        ) : (
          <button key={t.key} type="button" className={cls} aria-pressed={isActive} onClick={() => onChange?.(t.key)}>
            {inner}
          </button>
        );
      })}
    </nav>
  );
}
