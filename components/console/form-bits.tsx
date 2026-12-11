"use client";

import type { ReactNode } from "react";
import { Field, Input, Textarea } from "@/components/ui/field";

/* Small controlled inputs for list-shaped fields. Empty entries are dropped when saving. */

export function TextField({ label, value, onChange, hint, placeholder, type }: { label: string; value: string; onChange: (v: string) => void; hint?: string; placeholder?: string; type?: string }) {
  return <Field label={label} hint={hint}>{(a) => <Input {...a} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}</Field>;
}

export function LinesField({ label, value, onChange, hint, rows = 4 }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string; rows?: number }) {
  return (
    <Field label={label} hint={hint ?? "One per line"}>
      {(a) => <Textarea {...a} rows={rows} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />}
    </Field>
  );
}

export function CommaField({ label, value, onChange, hint, placeholder }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string; placeholder?: string }) {
  return (
    <Field label={label} hint={hint ?? "Comma-separated"}>
      {(a) => <Input {...a} value={value.join(",")} placeholder={placeholder} onChange={(e) => onChange(e.target.value.split(","))} />}
    </Field>
  );
}

export const clean = (xs: string[]) => xs.map((x) => x.trim()).filter(Boolean);

export function Panel({ title, description, children, actions, id }: { title: string; description?: ReactNode; children: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {description && <p className="text-[13px] text-ink-muted">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="rounded-card border border-hairline bg-surface-raised">{children}</div>
    </section>
  );
}
