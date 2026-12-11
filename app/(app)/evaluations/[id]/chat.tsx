"use client";

import { ArrowUp } from "lucide-react";
import { useRef, useState } from "react";
import { Markdown } from "@/components/console/markdown";
import { cn } from "@/lib/cn";

export type ChatItem = { id: string; role: "user" | "assistant"; content: string };

const SUGGESTED = ["Why this score?", "Draft my form answers", "What should I learn first?"];

/** Chat about one evaluation. Streams over SSE from /api/chat/[id]. */
export function Chat({ evaluationId, initial }: { evaluationId: string; initial: ChatItem[] }) {
  const [items, setItems] = useState<ChatItem[]>(initial);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const message = text.trim();
    if (!message || streaming) return;
    setError(null);
    setDraft("");
    const assistantId = `a-${Date.now()}`;
    setItems((xs) => [...xs, { id: `u-${Date.now()}`, role: "user", content: message }, { id: assistantId, role: "assistant", content: "" }]);
    setStreaming(true);
    const append = (t: string) => setItems((xs) => xs.map((x) => (x.id === assistantId ? { ...x, content: x.content + t } : x)));
    try {
      const res = await fetch(`/api/chat/${evaluationId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message }) });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Chat failed.");
      }
      if (!res.headers.get("content-type")?.startsWith("text/event-stream")) throw new Error("Chat failed. Reload the page and try again.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop() ?? "";
        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith("data:")) continue;
          const data = JSON.parse(line.slice(5)) as { t?: string; error?: string; done?: boolean };
          if (data.t) append(data.t);
          if (data.done) finished = true;
          if (data.error) throw new Error(data.error);
        }
        endRef.current?.scrollIntoView({ block: "nearest" });
      }
      if (!finished) throw new Error("The reply was cut off. Try again.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chat failed.");
      setItems((xs) => xs.filter((x) => !(x.id === assistantId && !x.content)));
    } finally {
      setStreaming(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 border-t border-hairline pt-8">
      <h2 className="text-[13px] font-semibold text-ink">Ask about this verdict</h2>
      {items.length > 0 && (
        <ol className="flex flex-col gap-5">
          {items.map((m, i) => (
            <li key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              {m.role === "user" ? (
                <p className="max-w-[80%] rounded-card border border-hairline bg-surface-raised px-3 py-2 text-[14px] leading-[21px] whitespace-pre-wrap text-ink shadow-[0_1px_0_var(--hairline)]">{m.content}</p>
              ) : (
                <div className="max-w-full min-w-0">
                  <Markdown>{m.content}</Markdown>
                  {streaming && i === items.length - 1 && <span aria-hidden className="animate-blink ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-accent" />}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <div ref={endRef} />
      {items.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTED.map((s) => (
            <button key={s} type="button" onClick={() => send(s)} className="rounded-button border border-hairline px-3 py-1.5 text-[13px] text-ink-muted hover:border-hairline-strong hover:text-ink">
              {s}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-terracotta-ink">
          {error}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="flex items-end gap-2 rounded-card border border-hairline bg-surface-raised p-2 focus-within:border-hairline-strong focus-within:shadow-focus"
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(draft);
            }
          }}
          rows={Math.min(6, Math.max(1, draft.split("\n").length))}
          maxLength={2000}
          placeholder="Ask anything about this posting. Answers only use your confirmed profile."
          aria-label="Message"
          className="min-h-8 flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] leading-[20px] text-ink outline-none placeholder:text-ink-muted"
        />
        <button
          type="submit"
          disabled={streaming || !draft.trim()}
          className="grid size-8 shrink-0 place-items-center rounded-input bg-accent-strong text-on-accent hover:bg-accent-deep disabled:opacity-45"
          aria-label="Send"
        >
          <ArrowUp className="size-4" />
        </button>
      </form>
    </section>
  );
}
