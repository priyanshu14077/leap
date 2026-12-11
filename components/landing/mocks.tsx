import { CircleCheck, FileSpreadsheet, FileText, Gauge, ListChecks, Sparkles, Upload } from "lucide-react";
import type { ReactNode } from "react";
import { StatusPill } from "@/components/ui/status-pill";
import { cn } from "@/lib/cn";
import { MockCard } from "./primitives";

/* Static product mocks for the landing page. Fictional companies and numbers. */

const mono = "font-mono text-[12px]";

function ChainStep({ icon, children, chip }: { icon: ReactNode; children: ReactNode; chip?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-input border border-hairline bg-surface-raised px-3 py-2 shadow-overlay",
        mono,
        chip ? "self-center" : "w-full",
      )}
    >
      <span aria-hidden className="text-accent-strong [&>svg]:size-3.5">
        {icon}
      </span>
      {children}
    </div>
  );
}

const Tick = () => <span aria-hidden className="mx-auto h-3 w-px bg-hairline-strong" />;

/** Card 1: a posting moving through the pipeline. */
export function PipelineMock() {
  return (
    <div className="flex w-full max-w-[260px] flex-col">
      <ChainStep chip icon={<FileText />}>
        Posting received
      </ChainStep>
      <Tick />
      <ChainStep icon={<ListChecks />}>12 requirements extracted</ChainStep>
      <Tick />
      <ChainStep icon={<Sparkles />}>Matched against your profile</ChainStep>
      <Tick />
      <ChainStep icon={<Gauge />}>
        Score <span className="tabular">3.4</span> · capped
      </ChainStep>
    </div>
  );
}

const DIMS: [string, number][] = [
  ["CV match", 4.7],
  ["Target fit", 4.5],
  ["Level fit", 4.6],
  ["Legitimacy", 4.4],
];

/** Card 2: a compact verdict. */
export function VerdictMock() {
  return (
    <MockCard className="max-w-[320px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[12px] font-semibold text-ink">Fernbank Labs</span>
          <span className="text-meta text-ink-muted">Backend Engineer, Platform</span>
        </div>
        <span className="tabular text-[32px] leading-none text-ink">4.6</span>
      </div>
      <div className="mt-3">
        <StatusPill kind="Strong apply" />
      </div>
      <p className="mt-3 text-ui text-ink">Every critical requirement has direct evidence in your profile.</p>
      <dl className="mt-3 flex flex-col gap-2 border-t border-hairline pt-3">
        {DIMS.map(([k, v]) => (
          <div key={k} className="flex items-center gap-3">
            <dt className="w-20 text-meta text-ink-muted">{k}</dt>
            <dd className="h-1 flex-1 overflow-hidden rounded-full bg-hairline">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${(v / 5) * 100}%` }} />
            </dd>
            <span className="tabular w-7 text-right text-meta text-ink">{v.toFixed(1)}</span>
          </div>
        ))}
      </dl>
    </MockCard>
  );
}

function PlanRow({ icon, text, action }: { icon: ReactNode; text: string; action: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-hairline px-3 py-2.5 last:border-0">
      <span aria-hidden className="text-ink-muted [&>svg]:size-3.5">
        {icon}
      </span>
      <span className="flex-1 text-ui text-ink">{text}</span>
      <span className="rounded-[4px] bg-accent-strong px-2 py-1 font-mono text-[10px] font-semibold text-on-accent uppercase">{action}</span>
    </div>
  );
}

/** Card 3: what to do next. */
export function PlanMock() {
  return (
    <MockCard className="max-w-[340px] p-0">
      <PlanRow icon={<Sparkles />} text="Lead with the gateway project" action="Tailor" />
      <PlanRow icon={<ListChecks />} text="Kubernetes in production is missing" action="Learn" />
      <PlanRow icon={<CircleCheck />} text="Who owns on-call in the first quarter?" action="Ask" />
    </MockCard>
  );
}

/** Use case: paste a posting. */
export function PasteMock() {
  return (
    <MockCard>
      <div className="flex items-center gap-2 border-b border-hairline pb-2 font-mono text-[12px] text-ink-muted">
        <FileText aria-hidden className="size-3.5" /> jobs.lever.co/mossgate/…
      </div>
      <p className="mt-3 text-meta leading-[18px] text-ink-muted">
        We&rsquo;re looking for a full-stack engineer with 3+ years of TypeScript, experience owning Postgres schemas, and
        comfort shipping to production weekly. Nice to have: event streaming…
      </p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-mono text-[11px] text-ink-muted">2 guard checks passed</span>
        <span className="rounded-full bg-accent-strong px-3 py-1.5 text-meta font-medium text-on-accent">Evaluate</span>
      </div>
    </MockCard>
  );
}

const SHEET: { co: string; status: "done" | "evaluating" | "queued" | "needs_input"; score?: number }[] = [
  { co: "Fernbank Labs", status: "done", score: 4.6 },
  { co: "Larchway Health", status: "done", score: 3.4 },
  { co: "Mossgate", status: "evaluating" },
  { co: "Brackenridge", status: "queued" },
  { co: "Quillfield", status: "needs_input" },
];

/** Use case: spreadsheet queue. */
export function SheetMock() {
  return (
    <MockCard className="p-0">
      <div className="flex items-center gap-2 border-b border-hairline px-4 py-2.5 font-mono text-[12px] text-ink-muted">
        <FileSpreadsheet aria-hidden className="size-3.5" /> postings.xlsx · 5 rows
      </div>
      {SHEET.map((r) => (
        <div key={r.co} className="flex h-10 items-center gap-3 border-b border-hairline px-4 text-ui last:border-0">
          <span className="flex-1 text-ink">{r.co}</span>
          <span className="tabular w-8 text-right text-score text-ink">{r.score?.toFixed(1) ?? "—"}</span>
          <StatusPill kind={r.status} />
        </div>
      ))}
    </MockCard>
  );
}

/** Use case: watchlist matches. */
export function WatchMock() {
  return (
    <MockCard>
      <div className="flex flex-wrap gap-1.5">
        {["Fernbank Labs · Greenhouse", "Mossgate · Lever", "Brackenridge · Ashby"].map((c) => (
          <span key={c} className="rounded-pill border border-hairline bg-surface px-2 py-1 font-mono text-[11px] text-ink-muted">
            {c}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-col">
        {[
          ["Platform Engineer", "Fernbank Labs", 82],
          ["Backend Engineer, Payments", "Mossgate", 74],
          ["Data Engineer", "Brackenridge", 61],
        ].map(([t, c, s]) => (
          <div key={t as string} className="flex items-center justify-between gap-3 border-t border-hairline py-2.5 first:border-0">
            <div className="flex flex-col">
              <span className="text-ui text-ink">{t}</span>
              <span className="text-meta text-ink-muted">{c}</span>
            </div>
            <span className="tabular text-score text-accent-strong">{s}%</span>
          </div>
        ))}
      </div>
    </MockCard>
  );
}

/** Use case: chat about a verdict. */
export function ChatMock() {
  return (
    <MockCard className="flex flex-col gap-3">
      <div className="ml-auto max-w-[80%] rounded-card bg-surface px-3 py-2 text-ui text-ink">Why this score?</div>
      <p className="text-ui text-ink">
        The total is held at <span className="tabular">3.4</span> because Kubernetes in production is a stated critical
        requirement, and your profile has no evidence of it. Everything else matches strongly
        <span aria-hidden className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-accent" />
      </p>
      <div className="flex gap-2">
        {["Draft my form answers", "What should I learn first?"].map((p) => (
          <span key={p} className="rounded-button border border-hairline px-2 py-1 text-meta text-ink-muted">
            {p}
          </span>
        ))}
      </div>
    </MockCard>
  );
}

/** How it works, step 1. */
export function UploadMock() {
  return (
    <MockCard>
      <div className="flex flex-col items-center gap-1 rounded-card border border-dashed border-hairline-strong px-4 py-6 text-center">
        <Upload aria-hidden className="size-4 text-accent-strong" />
        <span className="text-ui font-medium text-ink">resume.pdf</span>
        <span className="font-mono text-[11px] text-ink-muted">2 pages · 184 KB</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-meta">
        {[
          ["Experience", "4 roles"],
          ["Projects", "3"],
          ["Skills", "21"],
          ["Confirmed", "by you"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between rounded-input bg-surface px-2 py-1.5">
            <span className="text-ink-muted">{k}</span>
            <span className="text-ink">{v}</span>
          </div>
        ))}
      </div>
    </MockCard>
  );
}
