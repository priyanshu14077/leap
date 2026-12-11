"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { cn } from "@/lib/cn";

/**
 * File drop target. Type and size checks here are for UX only; the server re-validates
 * every upload (magic bytes, size, page count).
 */
export function Dropzone({
  accept,
  acceptLabel,
  maxBytes,
  label,
  onFile,
  disabled,
  error,
  forceDragOver,
}: {
  accept: string;
  acceptLabel: string;
  maxBytes: number;
  label: string;
  onFile: (file: File) => void;
  disabled?: boolean;
  error?: string;
  /** For the /design gallery only. */
  forceDragOver?: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string>();
  const shownError = error ?? localError;
  const isOver = over || forceDragOver;

  function take(file: File | undefined) {
    if (!file) return;
    if (file.size > maxBytes) {
      setLocalError(`That file is ${(file.size / 1_048_576).toFixed(1)} MB; the limit is ${maxBytes / 1_048_576} MB.`);
      return;
    }
    setLocalError(undefined);
    onFile(file);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    if (!disabled) take(e.dataTransfer.files[0]);
  }

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-card border border-dashed px-6 py-10 text-center",
          "transition-[background-color,border-color] duration-[120ms] ease-out",
          "has-[:focus-visible]:shadow-focus",
          isOver ? "border-accent bg-accent-tint" : "border-hairline-strong bg-surface-raised hover:border-accent",
          shownError && !isOver && "border-terracotta",
          disabled && "pointer-events-none opacity-45",
        )}
      >
        <span className="text-ui font-medium text-ink">{label}</span>
        <span className="text-meta text-ink-muted">
          {acceptLabel} · up to <span className="tabular">{maxBytes / 1_048_576}</span> MB
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {shownError && <p className="text-meta text-terracotta-ink">{shownError}</p>}
    </div>
  );
}
