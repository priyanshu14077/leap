"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-input border border-hairline bg-surface-raised px-3 text-ui text-ink placeholder:text-ink-muted " +
  "transition-[border-color,box-shadow] duration-[120ms] ease-out outline-none " +
  "focus:border-hairline-strong focus:shadow-focus disabled:opacity-45 " +
  "aria-[invalid=true]:border-terracotta";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-24 py-2 leading-[20px]", className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative block">
      <select className={cn(control, "h-9 appearance-none pr-8", className)} {...props}>
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 12 12"
        className="pointer-events-none absolute top-1/2 right-3 size-3 -translate-y-1/2 text-ink-muted"
      >
        <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </span>
  );
}

/** Label + control + hint/error. Pass the control as a render function to receive id and aria props. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: (a: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  const msg = error ?? hint;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="text-meta font-medium text-ink-muted">
        {label}
      </label>
      {children({ id, ...(error ? { "aria-invalid": true } : {}), ...(msg ? { "aria-describedby": msgId } : {}) })}
      {msg && (
        <p id={msgId} className={cn("text-meta", error ? "text-terracotta-ink" : "text-ink-muted")}>
          {msg}
        </p>
      )}
    </div>
  );
}
