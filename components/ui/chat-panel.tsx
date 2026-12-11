"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

export type ChatMessage = { id: string; role: "user" | "assistant"; content: ReactNode };

export const SUGGESTED_PROMPTS = ["Why this score?", "Draft my form answers", "What should I learn first?"];

/**
 * Presentational chat panel, docked inside the evaluation drawer. Phase 6 wires it to the
 * streaming route; assistant content arrives already rendered as safe Markdown.
 */
export function ChatPanel({
  messages,
  streaming,
  disabled,
  onSend,
}: {
  messages: ChatMessage[];
  streaming?: boolean;
  disabled?: boolean;
  onSend: (text: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const inputId = useId();
  function send(text: string) {
    const t = text.trim();
    if (!t || disabled || streaming) return;
    onSend(t);
    setDraft("");
  }
  return (
    <section aria-label="Chat about this evaluation" className="flex flex-col border-t border-hairline">
      <div className="flex flex-col gap-4 px-5 py-4" aria-live="polite">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={m.id} className="ml-auto max-w-[85%] rounded-card bg-surface-raised px-3 py-2 text-body text-ink">
              {m.content}
            </div>
          ) : (
            <div key={m.id} className="max-w-full text-body text-ink">
              {m.content}
              {streaming && i === messages.length - 1 && (
                <span aria-hidden className="animate-blink ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-accent" />
              )}
            </div>
          ),
        )}
      </div>
      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {SUGGESTED_PROMPTS.map((p) => (
            <Button key={p} variant="ghost" size="sm" className="border-hairline" onClick={() => send(p)} disabled={disabled}>
              {p}
            </Button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2 border-t border-hairline px-5 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label className="sr-only" htmlFor={inputId}>
          Message
        </label>
        <input
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={disabled ? "Chat is unavailable" : "Ask about this evaluation…"}
          disabled={disabled}
          className={cn(
            "h-9 min-w-0 flex-1 rounded-input border border-hairline bg-surface-raised px-3 text-ui text-ink outline-none",
            "placeholder:text-ink-muted focus:border-hairline-strong focus:shadow-focus disabled:opacity-45",
          )}
        />
        <Button type="submit" disabled={disabled || streaming || !draft.trim()}>
          Send
        </Button>
      </form>
    </section>
  );
}
