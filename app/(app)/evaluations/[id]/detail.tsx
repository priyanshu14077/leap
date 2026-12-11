"use client";

import { ArrowUpRight, ChevronDown, ChevronRight, ChevronUp, RotateCcw, ShieldAlert, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { AutoRefresh } from "@/components/console/auto-refresh";
import { PageHeader } from "@/components/console/page-header";
import { isTyping } from "@/components/console/shell";
import { KIND_LABEL, StatusIcon, rowKind } from "@/components/console/status-icon";
import { Button } from "@/components/ui/button";
import { RequirementTable } from "@/components/ui/requirement-table";
import { useToast } from "@/components/ui/toast";
import { VerdictCard } from "@/components/ui/verdict-card";
import { deleteEvaluations, provideJd, retryEvaluations } from "@/lib/actions/evaluations";
import { cn } from "@/lib/cn";
import type { EvaluationDetail } from "@/lib/data";
import { Chat, type ChatItem } from "./chat";

const fmt = (d: Date | null) => (d ? new Date(d).toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export function EvaluationDetailView({ ev, chat, prevId, nextId }: { ev: EvaluationDetail; chat: ChatItem[]; prevId: string | null; nextId: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const kind = rowKind(ev);
  const busy = ev.status === "queued" || ev.status === "evaluating";

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") router.push("/evaluations");
      else if ((e.key === "k" || e.key === "ArrowUp") && prevId) router.push(`/evaluations/${prevId}`);
      else if ((e.key === "j" || e.key === "ArrowDown") && nextId) router.push(`/evaluations/${nextId}`);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, prevId, nextId]);

  const rerun = () =>
    start(async () => {
      const r = await retryEvaluations([ev.id]);
      if (r.ok) router.refresh();
      else toast(r.error, "error");
    });
  const remove = () =>
    start(async () => {
      await deleteEvaluations([ev.id]);
      toast(`Deleted LEAP-${ev.number}.`);
      router.push("/evaluations");
    });

  const r = ev.result;

  return (
    <>
      <AutoRefresh active={busy} />
      <PageHeader
        title={
          <>
            <Link href="/evaluations" className="text-ink-muted no-underline hover:text-ink">
              Evaluations
            </Link>
            <ChevronRight aria-hidden className="size-3.5 text-ink-muted" />
            <span className="tabular">LEAP-{ev.number}</span>
          </>
        }
        actions={
          <>
            <IconLink href={prevId ? `/evaluations/${prevId}` : null} label="Previous (K)">
              <ChevronUp className="size-4" />
            </IconLink>
            <IconLink href={nextId ? `/evaluations/${nextId}` : null} label="Next (J)">
              <ChevronDown className="size-4" />
            </IconLink>
            <IconLink href="/evaluations" label="Close (Esc)">
              <X className="size-4" />
            </IconLink>
          </>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <div className="min-w-0 flex-1 lg:overflow-y-auto">
          <article className="mx-auto flex max-w-[780px] flex-col gap-7 px-5 py-7 sm:px-10">
            <header className="flex flex-col gap-1.5">
              <h1 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-ink">{ev.role || (busy ? "Reading posting…" : "Untitled role")}</h1>
              <p className="text-[13px] text-ink-muted">{[ev.company, ev.location].filter(Boolean).join(" · ") || " "}</p>
            </header>

            {busy && <Progress status={ev.status} />}
            {ev.status === "needs_input" && <ProvideJd id={ev.id} />}
            {ev.status === "failed" && (
              <div className="flex flex-col items-start gap-3 rounded-card border border-terracotta/30 bg-terracotta-tint p-4">
                <p className="text-ui font-medium text-terracotta-ink">This evaluation failed.</p>
                <p className="text-[13px] text-ink">{ev.error}</p>
                <Button size="sm" variant="secondary" onClick={rerun} disabled={pending}>
                  <RotateCcw className="size-3.5" /> Try again
                </Button>
              </div>
            )}

            {r && ev.status === "done" && (
              <>
                <VerdictCard total={r.total} decision={r.decision} verdict={r.verdict} scores={r.scores} caps={r.caps_applied} injectionFlags={r.injection_flags} />
                {r.overridden && (
                  <p className="-mt-5 text-[12px] text-ink-muted">
                    Score recomputed from the six dimensions and caps. The model&rsquo;s own total was <span className="tabular">{r.model_total.toFixed(1)}</span>.
                  </p>
                )}

                <Section title="Requirements" count={r.requirements.length}>
                  <RequirementTable requirements={r.requirements} />
                </Section>

                <div className="grid gap-8 md:grid-cols-2">
                  <Section title="Strengths">
                    <ul className="flex flex-col gap-2">
                      {r.strengths.map((s) => (
                        <li key={s} className="flex gap-2 text-[13px] leading-[20px] text-ink">
                          <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </Section>
                  <Section title="Ask before you commit">
                    {r.ask_before_commit.length ? (
                      <ol className="flex flex-col gap-2">
                        {r.ask_before_commit.map((q, i) => (
                          <li key={q} className="flex gap-2 text-[13px] leading-[20px] text-ink">
                            <span className="tabular text-ink-muted">{i + 1}.</span>
                            {q}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-[13px] text-ink-muted">The posting answers the usual questions.</p>
                    )}
                  </Section>
                </div>

                <Section title="Gaps" count={r.gaps.length}>
                  {r.gaps.length === 0 ? (
                    <p className="text-[13px] text-ink-muted">No gaps worth naming.</p>
                  ) : (
                    <ul className="flex flex-col divide-y divide-hairline overflow-hidden rounded-card border border-hairline">
                      {r.gaps.map((g) => (
                        <li key={g.gap} className="flex flex-col gap-1 px-4 py-3">
                          <span className="flex items-center gap-2 text-[14px] font-medium text-ink">
                            <span
                              className={cn(
                                "rounded-pill px-1.5 py-0.5 text-[11px] font-semibold capitalize",
                                g.severity === "high" ? "bg-terracotta-tint text-terracotta-ink" : g.severity === "medium" ? "bg-ochre-tint text-ochre-ink" : "bg-surface text-ink-muted",
                              )}
                            >
                              {g.severity}
                            </span>
                            {g.gap}
                          </span>
                          <span className="text-[13px] leading-[20px] text-ink-muted">{g.mitigation}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Section>

                <Section title="Tailoring plan">
                  <div className="flex flex-col gap-4">
                    {r.tailoring.lead_with.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <p className="text-[12px] font-medium text-ink-muted">Lead with</p>
                        <ul className="flex flex-col gap-1.5">
                          {r.tailoring.lead_with.map((b) => (
                            <li key={b} className="border-l-2 border-accent pl-3 text-[13px] leading-[20px] text-ink">
                              {b}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Chips label="Keywords you already have" items={r.tailoring.keywords_present} tone="good" />
                    <Chips label="Keywords from the posting you can't claim yet" items={r.tailoring.keywords_missing} tone="missing" />
                  </div>
                </Section>

                <Section title="Legitimacy">
                  <div className="flex flex-col gap-2">
                    <p className={cn("text-[14px] font-medium", r.legitimacy.tier === "High confidence" ? "text-accent-strong" : r.legitimacy.tier === "Suspicious" ? "text-terracotta-ink" : "text-ochre-ink")}>
                      {r.legitimacy.tier}
                    </p>
                    <ul className="flex flex-col gap-1">
                      {r.legitimacy.signals.map((s) => (
                        <li key={s.signal} className="flex gap-2 text-[13px] leading-[20px]">
                          <span aria-hidden className={s.weight === "positive" ? "text-accent-strong" : s.weight === "negative" ? "text-terracotta-ink" : "text-ink-muted"}>
                            {s.weight === "positive" ? "+" : s.weight === "negative" ? "−" : "·"}
                          </span>
                          <span className="text-ink">
                            <span className="font-medium">{s.signal}:</span> <span className="text-ink-muted">{s.finding}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Section>
              </>
            )}

            {ev.jdText && (
              <details className="group rounded-card border border-hairline">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13px] font-medium text-ink">
                  <ChevronRight aria-hidden className="size-3.5 text-ink-muted transition-transform group-open:rotate-90" />
                  Job description <span className="font-normal text-ink-muted">(as the model saw it)</span>
                </summary>
                <pre className="max-h-[420px] overflow-y-auto border-t border-hairline px-4 py-3 font-sans text-[13px] leading-[20px] whitespace-pre-wrap text-ink-muted">{ev.jdText}</pre>
              </details>
            )}

            {r && ev.status === "done" && <Chat evaluationId={ev.id} initial={chat} />}
          </article>
        </div>

        <aside className="shrink-0 border-t border-hairline bg-surface/60 lg:w-[288px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <div className="flex flex-col gap-5 p-5">
            <Props>
              <Prop label="Status">
                <span className="flex items-center gap-2">
                  <StatusIcon kind={kind} /> {KIND_LABEL[kind]}
                </span>
              </Prop>
              <Prop label="Score">
                <span className="tabular">{ev.total != null ? `${ev.total.toFixed(1)} / 5` : "—"}</span>
              </Prop>
            </Props>
            <Props>
              <Prop label="Company">{ev.company ?? "—"}</Prop>
              <Prop label="Location">{ev.location || "—"}</Prop>
              {r && <Prop label="Work model">{r.work_model === "unknown" ? "Not stated" : <span className="capitalize">{r.work_model}</span>}</Prop>}
              {r && <Prop label="Seniority">{r.seniority || "—"}</Prop>}
              {r && <Prop label="Experience">{r.years_required ?? "Not stated"}</Prop>}
              {r && <Prop label="Salary">{r.stated_salary ?? "Not stated"}</Prop>}
            </Props>
            <Props>
              <Prop label="Source">{{ paste: "Pasted", sheet: "Spreadsheet", ats: "Watchlist" }[ev.source]}</Prop>
              {ev.url && (
                <Prop label="Link">
                  <a href={ev.url} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1 truncate text-accent-strong">
                    {new URL(ev.url).hostname} <ArrowUpRight className="size-3" />
                  </a>
                </Prop>
              )}
              <Prop label="Created">
                <span className="tabular">{fmt(ev.createdAt)}</span>
              </Prop>
              <Prop label="Evaluated">
                <span className="tabular">{fmt(ev.evaluatedAt)}</span>
              </Prop>
            </Props>
            {ev.guardFlags.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-input bg-terracotta-tint p-3">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-terracotta-ink">
                  <ShieldAlert className="size-3.5" /> Posting guard
                </p>
                <ul className="flex flex-col gap-1">
                  {ev.guardFlags.map((f) => (
                    <li key={f} className="text-[12px] leading-[17px] text-ink">
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex gap-2">
              {(ev.status === "done" || ev.status === "failed") && (
                <Button size="sm" variant="secondary" onClick={rerun} disabled={pending} className="rounded-input">
                  <RotateCcw className="size-3.5" /> Re-run
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={remove} disabled={pending} className="rounded-input text-terracotta-ink hover:border-terracotta/40">
                <Trash2 className="size-3.5" /> Delete
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

function IconLink({ href, label, children }: { href: string | null; label: string; children: ReactNode }) {
  const cls = "grid size-7 place-items-center rounded-input text-ink-muted";
  return href ? (
    <Link href={href} aria-label={label} title={label} className={cn(cls, "hover:bg-surface hover:text-ink")}>
      {children}
    </Link>
  ) : (
    <span aria-hidden className={cn(cls, "opacity-40")}>
      {children}
    </span>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
        {title}
        {count != null && <span className="tabular font-normal text-ink-muted">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

function Props({ children }: { children: ReactNode }) {
  return <dl className="flex flex-col gap-2.5 border-b border-hairline pb-5 last:border-0">{children}</dl>;
}
function Prop({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-2 text-[13px]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-ink">{children}</dd>
    </div>
  );
}

function Chips({ label, items, tone }: { label: string; items: string[]; tone: "good" | "missing" }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] font-medium text-ink-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((k) => (
          <span key={k} className={cn("rounded-pill px-2 py-0.5 text-[12px]", tone === "good" ? "bg-accent-tint text-accent-strong" : "border border-dashed border-hairline-strong text-ink-muted")}>
            {k}
          </span>
        ))}
      </div>
    </div>
  );
}

function Progress({ status }: { status: string }) {
  const steps = ["Extracting requirements", "Matching against your profile", "Scoring six dimensions", "Writing the verdict"];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (status !== "evaluating") return;
    const t = setInterval(() => setI((n) => Math.min(steps.length - 1, n + 1)), 7000);
    return () => clearInterval(t);
  }, [status, steps.length]);
  return (
    <div className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-5">
      <p className="flex items-center gap-2 text-ui font-medium text-ink">
        <StatusIcon kind={status === "queued" ? "queued" : "evaluating"} />
        {status === "queued" ? "Queued. It starts as soon as the one ahead finishes." : "Evaluating. This usually takes 20–60 seconds."}
      </p>
      {status === "evaluating" && (
        <ol className="flex flex-col gap-1.5 pl-6">
          {steps.map((s, n) => (
            <li key={s} className={cn("text-[13px] transition-colors", n < i ? "text-ink-muted line-through decoration-hairline-strong" : n === i ? "text-ink" : "text-ink-muted/60")}>
              {s}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ProvideJd({ id }: { id: string }) {
  const router = useRouter();
  const [jd, setJd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-3 rounded-card border border-ochre/40 bg-ochre-tint p-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await provideJd(id, jd);
          if (r.ok) router.refresh();
          else setError(r.error);
        });
      }}
    >
      <p className="text-ui font-medium text-ochre-ink">This row has no job description.</p>
      <p className="text-[13px] text-ink">Paste it here and it joins the queue.</p>
      <textarea
        value={jd}
        onChange={(e) => setJd(e.target.value)}
        rows={8}
        aria-label="Job description"
        className="rounded-input border border-hairline bg-surface-raised px-3 py-2 text-[13px] text-ink outline-none focus:border-hairline-strong focus:shadow-focus"
      />
      {error && <p className="text-[12px] text-terracotta-ink">{error}</p>}
      <Button type="submit" size="sm" disabled={pending || !jd.trim()} className="self-start rounded-input">
        Evaluate
      </Button>
    </form>
  );
}
