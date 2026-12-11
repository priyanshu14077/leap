"use client";

import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { fade, spring } from "@/lib/design/motion";
import { fuzzyFilter } from "@/lib/fuzzy";

export type Command = { id: string; group: string; label: string; hint?: string; run: () => void };

/** ⌘K / Ctrl+K palette. Grouped actions, fuzzy search, matched characters in bold. */
export function CommandPalette({
  commands,
  open,
  onOpenChange,
}: {
  commands: Command[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const results = useMemo(() => fuzzyFilter(query, commands, (c) => c.label), [query, commands]);
  const groups = useMemo(() => {
    const m = new Map<string, typeof results>();
    for (const r of results) m.set(r.item.group, [...(m.get(r.item.group) ?? []), r]);
    return [...m.entries()];
  }, [results]);
  const flat = groups.flatMap(([, rs]) => rs);

  function close() {
    onOpenChange(false);
    setQuery("");
    setCursor(0);
  }
  function run(i: number) {
    const r = flat[i];
    if (!r) return;
    close();
    r.item.run();
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={close}
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="relative w-full max-w-[var(--palette-w)] overflow-hidden rounded-overlay border border-hairline bg-surface-raised shadow-overlay"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={spring}
          >
            <input
              ref={inputRef}
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={flat[cursor] ? `${listId}-${flat[cursor].item.id}` : undefined}
              placeholder="Type a command or search…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCursor((c) => Math.min(flat.length - 1, c + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCursor((c) => Math.max(0, c - 1));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  run(cursor);
                } else if (e.key === "Escape") {
                  close();
                }
              }}
              className="h-12 w-full border-b border-hairline bg-transparent px-4 text-body text-ink outline-none placeholder:text-ink-muted"
            />
            <div id={listId} role="listbox" className="max-h-80 overflow-y-auto p-2">
              {flat.length === 0 && <p className="px-3 py-6 text-center text-ui text-ink-muted">No matching commands.</p>}
              {groups.map(([group, rs]) => (
                <div key={group} role="group" aria-label={group} className="mb-1">
                  <div className="meta-caps px-3 pt-2 pb-1 text-ink-muted">{group}</div>
                  {rs.map((r) => {
                    const i = flat.indexOf(r);
                    const hits = new Set(r.match.indices);
                    return (
                      <div
                        key={r.item.id}
                        id={`${listId}-${r.item.id}`}
                        role="option"
                        aria-selected={i === cursor}
                        onMouseMove={() => setCursor(i)}
                        onClick={() => run(i)}
                        className={cn(
                          "flex h-9 cursor-pointer items-center justify-between rounded-input px-3 text-ui",
                          i === cursor ? "bg-accent-tint text-ink" : "text-ink",
                        )}
                      >
                        <span>
                          {r.item.label.split("").map((ch, ci) => (
                            <Fragment key={ci}>{hits.has(ci) ? <b className="font-semibold">{ch}</b> : ch}</Fragment>
                          ))}
                        </span>
                        {r.item.hint && <span className="text-meta text-ink-muted">{r.item.hint}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
