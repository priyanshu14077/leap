"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, use, useCallback, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/design/motion";

type Toast = { id: number; message: string; tone: "neutral" | "error" };
type Ctx = (message: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<Ctx | null>(null);

export function useToast(): Ctx {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

/** Bottom-left stack, 4 s each. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback<Ctx>((message, tone = "neutral") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 left-4 z-50 flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={spring}
              className={cn(
                "pointer-events-auto max-w-sm rounded-card border bg-surface-raised px-4 py-3 text-ui shadow-overlay",
                t.tone === "error" ? "border-terracotta text-terracotta-ink" : "border-hairline text-ink",
              )}
            >
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext>
  );
}
