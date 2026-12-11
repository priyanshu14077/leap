import type { ReactNode } from "react";

/** One serif line, one sans sentence, one primary action. No illustrations. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <h2 className="font-serif text-title text-ink">{title}</h2>
      <p className="max-w-md text-body text-ink-muted">{body}</p>
      {action}
    </div>
  );
}
