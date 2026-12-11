"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { fade, spring } from "@/lib/design/motion";

/**
 * "MorphingDialog": a card whose container and title share layoutIds with a detail panel,
 * so opening it morphs the card into the panel. Under reduced motion MotionConfig
 * (app/providers.tsx) turns the layout animation into an instant swap with a fade.
 */
export function MorphingCard({
  title,
  summary,
  detail,
}: {
  title: string;
  summary: ReactNode;
  detail: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <motion.button
        type="button"
        layoutId={`${id}-box`}
        transition={spring}
        onClick={() => setOpen(true)}
        className="flex w-full flex-col items-start gap-2 rounded-card border border-hairline bg-surface-raised p-4 text-left hover:border-hairline-strong"
        style={{ borderRadius: 10 }}
      >
        <motion.h3 layoutId={`${id}-title`} transition={spring} className="text-ui font-semibold text-ink">
          {title}
        </motion.h3>
        {summary}
      </motion.button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
            <motion.div
              className="absolute inset-0 bg-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={fade}
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <motion.div
              layoutId={`${id}-box`}
              transition={spring}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className="relative flex max-h-[80vh] w-full max-w-xl flex-col gap-3 overflow-y-auto border border-hairline bg-surface-raised p-6 shadow-overlay"
              style={{ borderRadius: 16 }}
            >
              <motion.h3 layoutId={`${id}-title`} transition={spring} className="font-serif text-title text-ink">
                {title}
              </motion.h3>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
                {detail}
              </motion.div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute top-4 right-4 rounded-input px-2 py-1 text-meta text-ink-muted hover:bg-surface"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
