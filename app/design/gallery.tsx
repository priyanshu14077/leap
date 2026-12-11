"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { ChatPanel, type ChatMessage } from "@/components/ui/chat-panel";
import { CommandPalette, type Command } from "@/components/ui/command-palette";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { Dropzone } from "@/components/ui/dropzone";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { MorphingCard } from "@/components/ui/morphing-card";
import { RequirementTable } from "@/components/ui/requirement-table";
import { ScoreGauge, SlidingNumber } from "@/components/ui/score-gauge";
import { StatusPill, type PillKind } from "@/components/ui/status-pill";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { VerdictCard } from "@/components/ui/verdict-card";
import { sampleRequirements, sampleRows, sampleVerdict, sampleVerdictFlagged, type SampleRow } from "@/lib/design/samples";

const COLORS: { name: string; use: string; text?: boolean }[] = [
  { name: "canvas", use: "Page background, hero stage, app-shell frame" },
  { name: "surface", use: "Panels, sidebar, cards, table body" },
  { name: "surface-raised", use: "Active row, focused input, modal, drawer, verdict card" },
  { name: "ink", use: "Main text", text: true },
  { name: "ink-muted", use: "Metadata, labels, placeholders", text: true },
  { name: "hairline", use: "Every border, 1px" },
  { name: "hairline-strong", use: "Focused input border, table header bottom" },
  { name: "accent", use: "Gauges, bars, dots, active indicators" },
  { name: "accent-strong", use: "Primary button fill, links, accent text", text: true },
  { name: "accent-deep", use: "Primary button hover / pressed" },
  { name: "accent-tint", use: "Pill backgrounds" },
  { name: "ochre", use: "Consider fills and dots" },
  { name: "ochre-ink", use: "Consider text, tailoring hints, caps (AA)", text: true },
  { name: "ochre-tint", use: "Consider pill background" },
  { name: "terracotta", use: "Skip / error fills, destructive button" },
  { name: "terracotta-ink", use: "Error and injection-flag text (AA)", text: true },
  { name: "terracotta-tint", use: "Skip pill, injection strip" },
];

const TYPE: { name: string; cls: string; spec: string; sample: string }[] = [
  { name: "display-xl", cls: "font-serif text-display-xl", spec: "72/76 serif −0.02em", sample: "Know which jobs" },
  { name: "display", cls: "font-serif text-display", spec: "44/50 serif", sample: "Evaluations" },
  { name: "title", cls: "font-serif text-title", spec: "26/32 serif", sample: "Strong match, one critical gap." },
  { name: "body", cls: "text-body", spec: "15/22 sans", sample: "Upload your resume once and evaluate any posting against it." },
  { name: "ui", cls: "text-ui font-medium", spec: "14/20 sans 500", sample: "Evaluate · Upload · Save" },
  { name: "meta", cls: "text-meta", spec: "12/16 sans", sample: "Evaluated 2 hours ago" },
  { name: "meta caps", cls: "meta-caps text-ink-muted", spec: "12/16 uppercase +0.06em", sample: "Company" },
  { name: "score-xl", cls: "tabular text-score-xl", spec: "56/56 mono", sample: "4.6" },
  { name: "score", cls: "tabular text-score", spec: "14/20 mono", sample: "3.8 · 12% · 09:42" },
];

const PILLS: PillKind[] = ["Strong apply", "Apply", "Consider", "Skip", "queued", "evaluating", "needs_input", "failed", "done"];

const columns: Column<SampleRow>[] = [
  { key: "company", header: "Company", cell: (r) => <span className="font-medium">{r.company}</span> },
  { key: "role", header: "Role", cell: (r) => r.role },
  { key: "location", header: "Location", className: "text-ink-muted", cell: (r) => r.location },
  { key: "score", header: "Score", align: "right", cell: (r) => <span className="tabular text-score">{r.total.toFixed(1)}</span> },
  { key: "decision", header: "Decision", cell: (r) => <StatusPill kind={r.decision} /> },
  { key: "date", header: "Evaluated", cell: (r) => <span className="tabular text-meta text-ink-muted">{r.evaluatedAt}</span> },
];

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-4 border-t border-hairline py-10">
      <div>
        <h2 className="font-serif text-title">{title}</h2>
        {note && <p className="mt-1 max-w-2xl text-meta text-ink-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function State({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="meta-caps text-ink-muted">{label}</span>
      {children}
    </div>
  );
}

export function Gallery() {
  const toast = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [active, setActive] = useState<string | null>("2");
  const [compact, setCompact] = useState(false);
  const [tab, setTab] = useState("all");
  const [file, setFile] = useState<string>();
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);

  const commands: Command[] = [
    { id: "e", group: "Actions", label: "Evaluate a JD", hint: "Paste a posting", run: () => toast("Evaluate a JD") },
    { id: "s", group: "Actions", label: "Upload a spreadsheet", hint: ".xlsx or .csv", run: () => toast("Upload a spreadsheet") },
    { id: "r", group: "Actions", label: "Upload a resume", hint: "PDF", run: () => toast("Upload a resume") },
    ...sampleRows.map((r) => ({ id: `c${r.id}`, group: "Jump to company…", label: r.company, run: () => toast(r.company) })),
  ];

  function fakeSend(text: string) {
    const id = String(Date.now());
    setChat((c) => [...c, { id: `${id}u`, role: "user", content: text }, { id: `${id}a`, role: "assistant", content: "" }]);
    setStreaming(true);
    const reply = "The total is held at 3.4 because Kubernetes in production is a stated critical requirement and your profile has no evidence of it.";
    let i = 0;
    const timer = setInterval(() => {
      i += 4;
      setChat((c) => c.map((m) => (m.id === `${id}a` ? { ...m, content: reply.slice(0, i) } : m)));
      if (i >= reply.length) {
        clearInterval(timer);
        setStreaming(false);
      }
    }, 30);
  }

  return (
    <div className="bg-canvas p-[var(--frame)]">
      <main className="mx-auto max-w-6xl rounded-card bg-surface px-6 sm:px-10">
        <header className="flex flex-col gap-2 py-12">
          <span className="meta-caps text-ink-muted">Leap · design system</span>
          <h1 className="font-serif text-display">Editorial Botanical Utility</h1>
          <p className="max-w-2xl text-body text-ink-muted">
            Warm paper surfaces, hairline structure and dense, keyboard-first layouts. Every value is a CSS variable in
            app/globals.css. Sample data is fictional.
          </p>
          <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-meta">
            {["color", "type", "space", "buttons", "inputs", "dropzone", "pills", "table", "gauge", "verdict", "requirements", "drawer", "morph", "palette", "chat", "tabs", "empty", "toasts"].map((s) => (
              <a key={s} href={`#${s}`}>
                {s}
              </a>
            ))}
          </nav>
        </header>

        <Section id="color" title="Colour" note="Text-coloured tokens are shown on --surface with their AA contrast checked in lib/design/contrast.test.ts.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLORS.map((c) => (
              <div key={c.name} className="flex items-center gap-3 rounded-card border border-hairline bg-surface-raised p-3">
                <span className="size-10 shrink-0 rounded-input border border-hairline" style={{ background: `var(--${c.name})` }} />
                <div className="min-w-0">
                  <div className="tabular text-score">--{c.name}</div>
                  <div className="text-meta text-ink-muted">{c.use}</div>
                  {c.text && (
                    <div className="text-ui font-medium" style={{ color: `var(--${c.name})` }}>
                      Sample text
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <State label="focus ring">
              <span className="block h-9 w-32 rounded-input border border-hairline-strong bg-surface-raised shadow-focus" />
            </State>
            <State label="overlay shadow">
              <span className="block h-9 w-32 rounded-card bg-surface-raised shadow-overlay" />
            </State>
            <State label="scrim">
              <span className="block h-9 w-32 rounded-card bg-scrim" />
            </State>
          </div>
        </Section>

        <Section id="type" title="Type" note="Instrument Serif for display, Plus Jakarta Sans for UI, JetBrains Mono (tabular) for every number.">
          <div className="flex flex-col divide-y divide-hairline">
            {TYPE.map((t) => (
              <div key={t.name} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6">
                <div className="w-48 shrink-0">
                  <div className="text-ui font-medium">{t.name}</div>
                  <div className="tabular text-meta text-ink-muted">{t.spec}</div>
                </div>
                <div className={`${t.cls} min-w-0 truncate`}>{t.sample}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="space" title="Space, radius, density">
          <div className="flex flex-wrap items-end gap-3">
            {[4, 8, 12, 16, 20, 24, 32, 48, 64].map((n) => (
              <div key={n} className="flex flex-col items-center gap-1">
                <span className="block bg-accent" style={{ width: n, height: n }} />
                <span className="tabular text-meta text-ink-muted">{n}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            {[
              ["input · pill", "rounded-input", 6],
              ["button · card", "rounded-card", 10],
              ["drawer · modal", "rounded-overlay", 16],
              ["hero frame", "rounded-hero", 28],
            ].map(([label, cls, px]) => (
              <div key={label as string} className="flex flex-col items-center gap-1">
                <span className={`block size-20 border border-hairline-strong bg-surface-raised ${cls}`} />
                <span className="text-meta text-ink-muted">
                  {label} <span className="tabular">{px}px</span>
                </span>
              </div>
            ))}
          </div>
          <p className="text-meta text-ink-muted">
            Rows <span className="tabular">40px</span> (compact <span className="tabular">32px</span>) · toolbar{" "}
            <span className="tabular">48px</span> · sidebar <span className="tabular">240px</span> · drawer{" "}
            <span className="tabular">560px</span>
          </p>
        </Section>

        <Section id="buttons" title="Button" note="Hover and press live; pressed scales to 0.98. Focus with Tab to see the ring.">
          {(["primary", "secondary", "ghost", "destructive"] as ButtonVariant[]).map((v) => (
            <div key={v} className="flex flex-wrap items-end gap-4">
              <State label={`${v} · default`}>
                <Button variant={v}>Evaluate</Button>
              </State>
              <State label="small">
                <Button variant={v} size="sm">
                  Evaluate
                </Button>
              </State>
              <State label="focus">
                <Button variant={v} className="shadow-focus">
                  Evaluate
                </Button>
              </State>
              <State label="disabled">
                <Button variant={v} disabled>
                  Evaluate
                </Button>
              </State>
            </div>
          ))}
        </Section>

        <Section id="inputs" title="Input, textarea, select">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Default" hint="Helper text in meta size.">
              {(a) => <Input {...a} placeholder="Company name" />}
            </Field>
            <Field label="Focused">
              {(a) => <Input {...a} defaultValue="Fernbank Labs" className="border-hairline-strong shadow-focus" />}
            </Field>
            <Field label="Error" error="Enter a Greenhouse, Lever or Ashby board URL.">
              {(a) => <Input {...a} defaultValue="example.com/careers" />}
            </Field>
            <Field label="Disabled">{(a) => <Input {...a} disabled defaultValue="Read only" />}</Field>
            <Field label="Select">
              {(a) => (
                <Select {...a} defaultValue="mid">
                  <option value="intern">Intern</option>
                  <option value="entry">Entry</option>
                  <option value="mid">Mid</option>
                  <option value="senior">Senior</option>
                </Select>
              )}
            </Field>
            <Field label="Select · error" error="Pick a level.">
              {(a) => (
                <Select {...a} defaultValue="">
                  <option value="">Choose…</option>
                </Select>
              )}
            </Field>
            <Field label="Textarea" className="sm:col-span-2 lg:col-span-3">
              {(a) => <Textarea {...a} placeholder="Paste the job description here…" />}
            </Field>
          </div>
        </Section>

        <Section id="dropzone" title="Dropzone" note="Drag a file over the first one to see the live drag-over state.">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <State label="default (live)">
              <div className="w-full">
                <Dropzone accept="application/pdf" acceptLabel="PDF" maxBytes={5 * 1_048_576} label={file ?? "Drop your resume, or click to choose"} onFile={(f) => setFile(f.name)} />
              </div>
            </State>
            <State label="drag over">
              <div className="w-full">
                <Dropzone accept=".xlsx,.csv" acceptLabel=".xlsx or .csv" maxBytes={5 * 1_048_576} label="Release to upload" onFile={() => {}} forceDragOver />
              </div>
            </State>
            <State label="error">
              <div className="w-full">
                <Dropzone accept="application/pdf" acceptLabel="PDF" maxBytes={5 * 1_048_576} label="Drop your resume" onFile={() => {}} error="That file is not a PDF." />
              </div>
            </State>
            <State label="disabled">
              <div className="w-full">
                <Dropzone accept="application/pdf" acceptLabel="PDF" maxBytes={5 * 1_048_576} label="Uploading…" onFile={() => {}} disabled />
              </div>
            </State>
          </div>
        </Section>

        <Section id="pills" title="Status pill">
          <div className="flex flex-wrap gap-2">
            {PILLS.map((p) => (
              <StatusPill key={p} kind={p} />
            ))}
          </div>
        </Section>

        <Section id="table" title="Data table" note="Click a row, or press J / K to move and Enter to open the drawer. The accent bar glides between rows. Below 640px it becomes a card list.">
          <label className="flex items-center gap-2 text-meta text-ink-muted">
            <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} /> Compact rows (32px)
          </label>
          <div className="rounded-card border border-hairline bg-surface">
            <DataTable
              rows={sampleRows}
              columns={columns}
              rowKey={(r) => r.id}
              activeKey={active}
              onActiveChange={setActive}
              onOpen={() => setDrawerOpen(true)}
              onClose={() => setDrawerOpen(false)}
              compact={compact}
              caption="Sample evaluations"
              mobileCard={(r) => (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{r.company}</span>
                    <span className="tabular text-score">{r.total.toFixed(1)}</span>
                  </div>
                  <span className="text-meta text-ink-muted">{r.role}</span>
                  <StatusPill kind={r.decision} />
                </div>
              )}
            />
          </div>
        </Section>

        <Section id="gauge" title="Score gauge" note="The number slides digit by digit. With reduced motion on, it appears without counting.">
          <div className="flex flex-wrap gap-8">
            <ScoreGauge total={4.6} decision="Strong apply" />
            <ScoreGauge total={4.1} decision="Apply" />
            <ScoreGauge total={3.4} decision="Consider" />
            <ScoreGauge total={2.3} decision="Skip" />
          </div>
          <div className="flex items-baseline gap-2 text-ui">
            SlidingNumber inline: <SlidingNumber value={87.5} className="text-score" />
          </div>
        </Section>

        <Section id="verdict" title="Verdict card">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <State label="with a cap">
              <VerdictCard {...sampleVerdict} />
            </State>
            <State label="with injection flags">
              <VerdictCard {...sampleVerdictFlagged} />
            </State>
          </div>
        </Section>

        <Section id="requirements" title="Requirement table" note="Evidence quotes truncate; hover for the full text.">
          <RequirementTable requirements={sampleRequirements} />
        </Section>

        <Section id="drawer" title="Slide-over drawer" note="560px from the right, spring 520/42, scrim. Full width below 900px. Esc closes.">
          <div>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Open drawer
            </Button>
          </div>
        </Section>

        <Section id="morph" title="Card → detail morph" note="Related-jobs cards expand into their detail panel.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {sampleRows.slice(0, 3).map((r) => (
              <MorphingCard
                key={r.id}
                title={r.role}
                summary={
                  <span className="text-meta text-ink-muted">
                    {r.company} · {r.location}
                  </span>
                }
                detail={
                  <div className="flex flex-col gap-3 text-body text-ink-muted">
                    <p>
                      {r.company} · {r.location}. Keyword overlap with your targets:{" "}
                      <span className="tabular text-ink">{Math.round(r.total * 18)}%</span>.
                    </p>
                    <div>
                      <Button>Evaluate</Button>
                    </div>
                  </div>
                }
              />
            ))}
          </div>
        </Section>

        <Section id="palette" title="Command palette" note="⌘K or Ctrl+K anywhere on this page. Matched characters are bold.">
          <div>
            <Button variant="secondary" onClick={() => setPaletteOpen(true)}>
              Open palette <kbd className="tabular text-meta text-ink-muted">⌘K</kbd>
            </Button>
          </div>
        </Section>

        <Section id="chat" title="Chat panel" note="Suggested prompts show until the first message. The streaming cursor is accent. This demo streams a canned reply.">
          <div className="max-w-[var(--drawer-w)] overflow-hidden rounded-card border border-hairline bg-surface">
            <ChatPanel messages={chat} streaming={streaming} onSend={fakeSend} />
          </div>
          <State label="disabled (daily limit reached)">
            <div className="w-full max-w-[var(--drawer-w)] overflow-hidden rounded-card border border-hairline bg-surface">
              <ChatPanel messages={[]} disabled onSend={() => {}} />
            </div>
          </State>
        </Section>

        <Section id="tabs" title="View tabs" note="The underline moves between tabs with a shared layoutId.">
          <div className="h-12 border-b border-hairline">
            <Tabs
              tabs={[
                { key: "all", label: "All", count: 5 },
                { key: "strong", label: "Strong apply", count: 1 },
                { key: "consider", label: "Consider", count: 2 },
                { key: "skip", label: "Skip", count: 1 },
              ]}
              active={tab}
              onChange={setTab}
            />
          </div>
        </Section>

        <Section id="empty" title="Empty state">
          <div className="rounded-card border border-hairline bg-surface-raised px-6">
            <EmptyState
              title="No evaluations yet."
              body="Paste a job posting or upload a spreadsheet, and each one gets a scored verdict."
              action={<Button>Evaluate a posting</Button>}
            />
          </div>
        </Section>

        <Section id="toasts" title="Toasts" note="Bottom-left, 4 seconds.">
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => toast("Evaluation saved.")}>
              Show toast
            </Button>
            <Button variant="secondary" onClick={() => toast("Daily evaluation limit reached (20).", "error")}>
              Show error toast
            </Button>
          </div>
        </Section>

        <p className="text-meta text-ink-muted">Educational project. Resumes and job posts are processed by Anthropic&rsquo;s API.</p>
      </main>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={sampleRows.find((r) => r.id === active)?.role ?? "Evaluation"}>
        <div className="flex flex-col gap-4 p-5">
          <VerdictCard {...sampleVerdict} />
          <RequirementTable requirements={sampleRequirements.slice(0, 3)} />
        </div>
        <ChatPanel messages={chat} streaming={streaming} onSend={fakeSend} />
      </Drawer>
      <CommandPalette commands={commands} open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
