"use client";

import { AnimatePresence, motion } from "motion/react";
import { FileSpreadsheet, Link2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { createPasteEvaluation, uploadSheet } from "@/lib/actions/evaluations";
import { cn } from "@/lib/cn";
import { fade, spring } from "@/lib/design/motion";

type Setup = { resume: boolean; profile: boolean; targets: boolean; claude: boolean };

/** Composer modal: paste a posting or upload a sheet. ⌘↵ submits, Esc closes. */
export function NewEvaluationDialog({ open, onClose, setup }: { open: false | "paste" | "sheet"; onClose: () => void; setup: Setup }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const blocker = !setup.profile
    ? { text: "Confirm your profile first. Every score is grounded in it.", href: "/profile", cta: "Go to profile" }
    : !setup.targets
      ? { text: "Set your targets first: roles, level and deal-breakers.", href: "/profile#targets", cta: "Set targets" }
      : !setup.claude
        ? { text: "ANTHROPIC_API_KEY isn't set, so evaluations can't run.", href: "/settings", cta: "See settings" }
        : null;

  return <AnimatePresence>{open && <Composer key={open} initialTab={open} onClose={onClose} blocker={blocker} />}</AnimatePresence>;
}

function Composer({ initialTab, onClose, blocker }: { initialTab: "paste" | "sheet"; onClose: () => void; blocker: { text: string; href: string; cta: string } | null }) {
  const [tab, setTab] = useState(initialTab);
  return (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="New evaluation"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={spring}
            className="relative flex max-h-[76vh] w-full max-w-[680px] flex-col overflow-hidden rounded-overlay border border-hairline bg-surface-raised shadow-overlay"
          >
            <div className="flex items-center gap-2 px-4 pt-3.5 pb-1 text-[12px] text-ink-muted">
              <LogoMark className="size-4" />
              <span className="font-medium text-ink">Leap</span>
              <span>›</span>
              <span>New evaluation</span>
              <div className="ml-auto flex items-center gap-1 rounded-input bg-surface p-0.5">
                {(["paste", "sheet"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={cn("h-6 rounded-[4px] px-2.5 text-[12px] font-medium transition-colors duration-[120ms]", tab === t ? "bg-surface-raised text-ink shadow-[0_0_0_1px_var(--hairline)]" : "text-ink-muted hover:text-ink")}
                  >
                    {t === "paste" ? "Paste posting" : "Spreadsheet"}
                  </button>
                ))}
              </div>
              <button type="button" onClick={onClose} className="ml-1 grid size-6 place-items-center rounded-input hover:bg-surface" aria-label="Close">
                <X className="size-3.5" />
              </button>
            </div>
            {blocker && (
              <div className="mx-4 mt-2 flex items-center justify-between gap-3 rounded-input bg-ochre-tint px-3 py-2 text-[13px] text-ochre-ink">
                {blocker.text}
                <Link href={blocker.href} onClick={onClose} className="shrink-0 font-semibold text-ochre-ink">
                  {blocker.cta} →
                </Link>
              </div>
            )}
            {tab === "paste" ? <PasteForm onDone={onClose} disabled={!!blocker} /> : <SheetForm onDone={onClose} disabled={!!blocker} />}
          </motion.div>
        </div>
  );
}

function PasteForm({ onDone, disabled }: { onDone: () => void; disabled: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [state, action, pending] = useActionState(createPasteEvaluation, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && state.data) {
      toast("Queued. Evaluating now.");
      onDone();
      router.push(`/evaluations/${state.data.id}`);
    }
  }, [state, onDone, router, toast]);

  return (
    <form
      ref={formRef}
      action={action}
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          formRef.current?.requestSubmit();
        }
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2 px-4 pt-3">
        <textarea
          name="jd"
          autoFocus
          aria-label="Job description"
          placeholder="Paste the job description…"
          className="min-h-[260px] flex-1 resize-none bg-transparent text-[15px] leading-[22px] text-ink outline-none placeholder:text-ink-muted"
        />
      </div>
      <div className="flex items-center gap-2 px-4 pb-3">
        <span className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-input border border-hairline px-2 focus-within:border-hairline-strong">
          <Link2 aria-hidden className="size-3.5 shrink-0 text-ink-muted" />
          <input name="url" type="url" inputMode="url" placeholder="Posting link (optional; Greenhouse, Lever or Ashby links can be fetched)" aria-label="Posting link" className="min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-ink-muted" />
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-2.5">
        <p className={cn("text-[12px]", state && !state.ok ? "text-terracotta-ink" : "text-ink-muted")} role={state && !state.ok ? "alert" : undefined}>
          {state && !state.ok ? state.error : "Treated as data: hidden text and embedded instructions are stripped and flagged."}
        </p>
        <Button type="submit" size="sm" disabled={pending || disabled} className="rounded-input">
          {pending ? "Queuing…" : "Evaluate"}
          <kbd className="tabular rounded-[3px] bg-on-accent/15 px-1 text-[10px]">⌘↵</kbd>
        </Button>
      </div>
    </form>
  );
}

function SheetForm({ onDone, disabled }: { onDone: () => void; disabled: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [state, action, pending] = useActionState(uploadSheet, null);
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.ok && state.data) {
      const { queued, needsInput } = state.data;
      toast(`${queued} queued${needsInput ? `, ${needsInput} need JD text` : ""}.`);
      onDone();
      router.push("/evaluations?view=active");
    }
  }, [state, onDone, router, toast]);

  return (
    <form action={action} className="flex flex-col">
      <div className="px-4 pt-3 pb-4">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const f = e.dataTransfer.files[0];
            if (f && inputRef.current) {
              const dt = new DataTransfer();
              dt.items.add(f);
              inputRef.current.files = dt.files;
              setFile(f);
            }
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-card border border-dashed px-6 py-10 text-center transition-colors duration-[120ms]",
            over ? "border-accent bg-accent-tint" : "border-hairline-strong hover:bg-surface",
          )}
        >
          <FileSpreadsheet aria-hidden className="size-5 text-accent-strong" />
          <span className="text-ui font-medium text-ink">{file ? file.name : "Drop a spreadsheet, or click to choose"}</span>
          <span className="text-meta text-ink-muted">.xlsx or .csv · up to 50 rows · 5 MB</span>
          <input ref={inputRef} name="sheet" type="file" accept=".xlsx,.csv" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <p className="mt-3 text-[12px] text-ink-muted">
          Columns: <code className="font-mono text-ink">company</code>, <code className="font-mono text-ink">role</code>, <code className="font-mono text-ink">link</code>,{" "}
          <code className="font-mono text-ink">jd</code>. Rows with an empty <code className="font-mono">jd</code> but a Greenhouse, Lever or Ashby link are fetched; other rows
          without a JD are marked “Needs input”. Extra columns are kept for the export.
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-hairline px-4 py-2.5">
        <p className={cn("text-[12px]", state && !state.ok ? "text-terracotta-ink" : "text-ink-muted")} role={state && !state.ok ? "alert" : undefined}>
          {state && !state.ok ? state.error : "Rows are evaluated one at a time."}
        </p>
        <Button type="submit" size="sm" disabled={pending || disabled || !file} className="rounded-input">
          {pending ? "Reading…" : "Queue rows"}
        </Button>
      </div>
    </form>
  );
}
