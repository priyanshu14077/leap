"use client";

import { motion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/design/motion";

export type Column<T> = {
  key: string;
  header: string;
  align?: "left" | "right";
  className?: string;
  cell: (row: T) => ReactNode;
};

/**
 * Dense master list. Keyboard: J / K move the active row, Enter opens it, Esc closes.
 * Keys are ignored while focus is in an input, textarea, select or contenteditable.
 * Below 640px the table is rendered as a card list.
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  activeKey,
  onActiveChange,
  onOpen,
  onClose,
  compact,
  caption,
  mobileCard,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  activeKey: string | null;
  onActiveChange: (key: string) => void;
  onOpen: (key: string) => void;
  onClose?: () => void;
  compact?: boolean;
  caption: string;
  mobileCard: (row: T) => ReactNode;
}) {
  const barId = useId();
  const rowRefs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable=true], [role=dialog]") && e.key !== "Escape") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const idx = rows.findIndex((r) => rowKey(r) === activeKey);
      if (e.key === "j" || e.key === "k") {
        if (!rows.length) return;
        e.preventDefault();
        const next = e.key === "j" ? Math.min(rows.length - 1, idx + 1) : Math.max(0, idx === -1 ? 0 : idx - 1);
        const key = rowKey(rows[next]);
        onActiveChange(key);
        rowRefs.current.get(key)?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && idx >= 0 && !t?.closest("button, a")) {
        e.preventDefault();
        onOpen(rowKey(rows[idx]));
      } else if (e.key === "Escape" && onClose) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, rowKey, activeKey, onActiveChange, onOpen, onClose]);

  const rowH = compact ? "h-8" : "h-10";

  return (
    <>
      <div className="hidden overflow-auto sm:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}. Use J and K to move, Enter to open, Escape to close.</caption>
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="border-b border-hairline-strong">
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    "meta-caps h-10 px-3 font-medium text-ink-muted",
                    c.align === "right" && "text-right",
                    c.className,
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = rowKey(row);
              const active = key === activeKey;
              return (
                <tr
                  key={key}
                  ref={(el) => {
                    if (el) rowRefs.current.set(key, el);
                    else rowRefs.current.delete(key);
                  }}
                  aria-selected={active}
                  onClick={() => {
                    onActiveChange(key);
                    onOpen(key);
                  }}
                  className={cn(
                    rowH,
                    "relative cursor-pointer border-b border-hairline text-ui transition-colors duration-[120ms]",
                    active ? "bg-surface-raised" : "hover:bg-surface-raised",
                  )}
                >
                  {columns.map((c, i) => (
                    <td
                      key={c.key}
                      className={cn(
                        "px-3 whitespace-nowrap",
                        i === 0 && "relative",
                        c.align === "right" && "text-right",
                        c.className,
                      )}
                    >
                      {i === 0 && active && (
                        <motion.span
                          layoutId={barId}
                          transition={spring}
                          aria-hidden
                          className="absolute inset-y-0 left-0 w-0.5 bg-accent"
                        />
                      )}
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-2 sm:hidden" aria-label={caption}>
        {rows.map((row) => {
          const key = rowKey(row);
          const active = key === activeKey;
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => {
                  onActiveChange(key);
                  onOpen(key);
                }}
                className={cn(
                  "relative w-full rounded-card border border-hairline p-3 text-left",
                  active ? "bg-surface-raised" : "bg-surface",
                )}
              >
                {active && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" />}
                {mobileCard(row)}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
