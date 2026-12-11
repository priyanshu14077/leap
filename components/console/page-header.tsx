import type { ReactNode } from "react";

/** 44px header bar at the top of the main panel. */
export function PageHeader({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-hairline px-4">
      <div className="flex shrink-0 items-center gap-2 text-[13px] font-medium whitespace-nowrap text-ink">{title}</div>
      {children}
      <div className="ml-auto flex items-center gap-1.5">{actions}</div>
    </header>
  );
}
