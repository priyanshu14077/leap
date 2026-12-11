"use client";

import { FileText, Plus, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { PageHeader } from "@/components/console/page-header";
import { CommaField, LinesField, Panel, TextField, clean } from "@/components/console/form-bits";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { discardDraft, saveProfile, saveTargets, uploadResume } from "@/lib/actions/profile";
import { cn } from "@/lib/cn";
import type { ProfileState } from "@/lib/data";
import { DEFAULT_TARGETS, EMPTY_PROFILE, LEVELS, type Profile, type Targets } from "@/lib/profile/schema";

export function ProfileView({ state }: { state: ProfileState }) {
  const [editing, setEditing] = useState(false);
  const mode: "draft" | "edit" | "view" | "empty" = state.draft ? "draft" : editing ? "edit" : state.profile ? "view" : "empty";

  return (
    <>
      <PageHeader title="Profile & targets" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[760px] flex-col gap-10 px-5 py-8 sm:px-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-ink">You, as the evaluator sees you.</h1>
            <p className="text-body text-ink-muted">Your confirmed profile is the only source of facts about you. Nothing from the resume is used until you confirm it.</p>
          </div>

          <ResumePanel state={state} />

          {mode === "draft" && <ProfileEditor key="draft" initial={state.draft!} draft onDone={() => setEditing(false)} />}
          {mode === "edit" && <ProfileEditor key="edit" initial={state.profile ?? EMPTY_PROFILE} onDone={() => setEditing(false)} />}
          {mode === "view" && <ProfileSummary profile={state.profile!} confirmedAt={state.confirmedAt} onEdit={() => setEditing(true)} />}
          {mode === "empty" && (
            <Panel title="Profile" description="Upload your resume above, or fill the profile in by hand.">
              <div className="flex items-center justify-between gap-3 p-4">
                <p className="text-[13px] text-ink-muted">No profile yet.</p>
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)} className="rounded-input">
                  Fill in manually
                </Button>
              </div>
            </Panel>
          )}

          <TargetsForm initial={state.targets} />
        </div>
      </div>
    </>
  );
}

/* ───────────── Resume ───────────── */

function ResumePanel({ state }: { state: ProfileState }) {
  const toast = useToast();
  const router = useRouter();
  const [res, action, pending] = useActionState(uploadResume, null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (!res) return;
    toast(res.ok ? (res.message ?? "Done.") : res.error, res.ok ? "neutral" : "error");
    router.refresh();
  }, [res, toast, router]);

  const submit = (f: File | undefined) => {
    if (!f || !inputRef.current) return;
    const dt = new DataTransfer();
    dt.items.add(f);
    inputRef.current.files = dt.files;
    formRef.current?.requestSubmit();
  };

  return (
    <Panel title="Resume" description="PDF only · up to 5 MB and 6 pages · stored privately">
      <form ref={formRef} action={action}>
        <input ref={inputRef} name="resume" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => submit(e.target.files?.[0])} tabIndex={-1} />
        {state.resume && !pending ? (
          <div className="flex items-center gap-3 p-4">
            <span className="grid size-9 place-items-center rounded-input bg-surface text-accent-strong">
              <FileText className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <a href={`/api/resume/${state.resume.id}`} target="_blank" rel="noopener" className="truncate text-[14px] font-medium text-ink no-underline hover:underline">
                {state.resume.filename}
              </a>
              <span className="tabular text-[12px] text-ink-muted">
                {state.resume.pages} page{state.resume.pages === 1 ? "" : "s"} · {(state.resume.sizeBytes / 1024).toFixed(0)} KB ·{" "}
                {new Date(state.resume.createdAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>
            <Button size="sm" variant="secondary" className="rounded-input" onClick={() => inputRef.current?.click()}>
              <Upload className="size-3.5" /> Replace
            </Button>
          </div>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              submit(e.dataTransfer.files[0]);
            }}
            className={cn(
              "m-3 flex w-[calc(100%-24px)] flex-col items-center gap-2 rounded-card border border-dashed px-6 py-10 text-center transition-colors duration-[120ms]",
              over ? "border-accent bg-accent-tint" : "border-hairline-strong hover:bg-surface",
            )}
          >
            {pending ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-hairline-strong border-t-accent-strong" aria-hidden />
                <span className="text-ui font-medium text-ink">Reading your resume…</span>
                <span className="text-meta text-ink-muted">Usually 10–30 seconds.</span>
              </>
            ) : (
              <>
                <Upload aria-hidden className="size-5 text-accent-strong" />
                <span className="text-ui font-medium text-ink">Drop your resume PDF, or click to choose</span>
                <span className="text-meta text-ink-muted">Leap drafts a profile; you check every field before it&rsquo;s used.</span>
              </>
            )}
          </button>
        )}
      </form>
    </Panel>
  );
}

/* ───────────── Profile: read view ───────────── */

function ProfileSummary({ profile: p, confirmedAt, onEdit }: { profile: Profile; confirmedAt: Date | null; onEdit: () => void }) {
  return (
    <Panel
      title="Profile"
      description={confirmedAt ? `Confirmed ${new Date(confirmedAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}` : undefined}
      actions={
        <Button size="sm" variant="secondary" onClick={onEdit} className="rounded-input">
          Edit
        </Button>
      }
    >
      <div className="flex flex-col divide-y divide-hairline">
        <div className="flex flex-col gap-1 p-4">
          <p className="text-[16px] font-semibold text-ink">{p.name}</p>
          <p className="text-[13px] text-ink-muted">{[p.location, p.email, ...p.links].filter(Boolean).join(" · ")}</p>
          {p.summary && <p className="mt-2 text-[14px] leading-[21px] text-ink">{p.summary}</p>}
        </div>
        {p.experience.length > 0 && (
          <Block label="Experience">
            {p.experience.map((x, i) => (
              <div key={i} className="flex flex-col gap-1">
                <p className="flex flex-wrap justify-between gap-x-3 text-[14px]">
                  <span className="font-medium text-ink">
                    {x.role} · {x.company}
                  </span>
                  <span className="tabular text-[12px] text-ink-muted">
                    {x.start} – {x.end ?? "now"}
                  </span>
                </p>
                <ul className="flex flex-col gap-0.5">
                  {x.bullets.map((b, j) => (
                    <li key={j} className="text-[13px] leading-[19px] text-ink-muted">
                      – {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Block>
        )}
        {p.projects.length > 0 && (
          <Block label="Projects">
            {p.projects.map((x, i) => (
              <div key={i} className="flex flex-col gap-0.5">
                <p className="text-[14px] font-medium text-ink">
                  {x.name} {x.stack.length > 0 && <span className="font-normal text-ink-muted">· {x.stack.join(", ")}</span>}
                </p>
                {x.bullets.map((b, j) => (
                  <p key={j} className="text-[13px] leading-[19px] text-ink-muted">
                    – {b}
                  </p>
                ))}
              </div>
            ))}
          </Block>
        )}
        {p.education.length > 0 && (
          <Block label="Education">
            {p.education.map((x, i) => (
              <p key={i} className="text-[14px] text-ink">
                {x.degree}, {x.institution} <span className="text-ink-muted">{[x.end, x.grade].filter(Boolean).join(" · ")}</span>
              </p>
            ))}
          </Block>
        )}
        {p.skills.length > 0 && (
          <Block label="Skills">
            {p.skills.map((s, i) => (
              <div key={i} className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[12px] font-medium text-ink-muted">{s.category}</span>
                {s.items.map((it) => (
                  <span key={it} className="rounded-pill bg-surface px-2 py-0.5 text-[12px] text-ink">
                    {it}
                  </span>
                ))}
              </div>
            ))}
          </Block>
        )}
        {p.certifications.length > 0 && (
          <Block label="Certifications">
            <p className="text-[13px] text-ink">{p.certifications.join(" · ")}</p>
          </Block>
        )}
      </div>
    </Panel>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-[120px_1fr]">
      <p className="text-[12px] font-medium text-ink-muted">{label}</p>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </div>
  );
}

/* ───────────── Profile: editor ───────────── */

type ListKey = "experience" | "projects" | "education" | "skills";

function ProfileEditor({ initial, draft, onDone }: { initial: Profile; draft?: boolean; onDone: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const [p, setP] = useState<Profile>(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const setAt = <K extends ListKey>(k: K, i: number, v: Partial<Profile[K][number]>) =>
    setP((x) => ({ ...x, [k]: (x[k] as Profile[K][number][]).map((it, j) => (j === i ? { ...it, ...v } : it)) }));
  const removeAt = (k: ListKey, i: number) => setP((x) => ({ ...x, [k]: (x[k] as unknown[]).filter((_, j) => j !== i) }));

  function confirm() {
    const out: Profile = {
      ...p,
      name: p.name.trim(),
      location: p.location.trim(),
      email: p.email?.trim() || null,
      summary: p.summary?.trim() || null,
      links: clean(p.links),
      certifications: clean(p.certifications),
      experience: p.experience.map((x) => ({ ...x, end: x.end?.trim() || null, location: x.location?.trim() || null, bullets: clean(x.bullets) })),
      projects: p.projects.map((x) => ({ ...x, url: x.url?.trim() || null, stack: clean(x.stack), bullets: clean(x.bullets) })),
      education: p.education.map((x) => ({ ...x, end: x.end?.trim() || null, grade: x.grade?.trim() || null })),
      skills: p.skills.map((s) => ({ ...s, items: clean(s.items) })).filter((s) => s.items.length),
    };
    start(async () => {
      const r = await saveProfile(out);
      if (!r.ok) return setError(r.error);
      toast(r.message ?? "Saved.");
      onDone();
      router.refresh();
    });
  }

  return (
    <Panel
      title={draft ? "Review the extracted profile" : "Edit profile"}
      description={draft ? "Check every field against your resume. Fix anything wrong; remove anything you can't stand behind." : undefined}
    >
      <div className="flex flex-col divide-y divide-hairline">
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <TextField label="Name" value={p.name} onChange={(v) => set("name", v)} />
          <TextField label="Location" value={p.location} onChange={(v) => set("location", v)} />
          <TextField label="Email" value={p.email ?? ""} onChange={(v) => set("email", v)} type="email" />
          <CommaField label="Links" value={p.links} onChange={(v) => set("links", v)} />
          <div className="sm:col-span-2">
            <Field label="Summary">{(a) => <Textarea {...a} rows={3} value={p.summary ?? ""} onChange={(e) => set("summary", e.target.value)} />}</Field>
          </div>
        </div>

        <ListSection title="Experience" onAdd={() => set("experience", [...p.experience, { company: "", role: "", start: "", end: null, location: null, bullets: [] }])}>
          {p.experience.map((x, i) => (
            <Item key={i} onRemove={() => removeAt("experience", i)}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Role" value={x.role} onChange={(v) => setAt("experience", i, { role: v })} />
                <TextField label="Company" value={x.company} onChange={(v) => setAt("experience", i, { company: v })} />
                <TextField label="Start" value={x.start} onChange={(v) => setAt("experience", i, { start: v })} placeholder="Jan 2023" />
                <TextField label="End" value={x.end ?? ""} onChange={(v) => setAt("experience", i, { end: v })} hint="Blank if current" />
              </div>
              <LinesField label="Bullets" value={x.bullets} onChange={(v) => setAt("experience", i, { bullets: v })} />
            </Item>
          ))}
        </ListSection>

        <ListSection title="Projects" onAdd={() => set("projects", [...p.projects, { name: "", stack: [], url: null, bullets: [] }])}>
          {p.projects.map((x, i) => (
            <Item key={i} onRemove={() => removeAt("projects", i)}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Name" value={x.name} onChange={(v) => setAt("projects", i, { name: v })} />
                <TextField label="URL" value={x.url ?? ""} onChange={(v) => setAt("projects", i, { url: v })} />
              </div>
              <CommaField label="Stack" value={x.stack} onChange={(v) => setAt("projects", i, { stack: v })} />
              <LinesField label="Bullets" value={x.bullets} onChange={(v) => setAt("projects", i, { bullets: v })} rows={3} />
            </Item>
          ))}
        </ListSection>

        <ListSection title="Education" onAdd={() => set("education", [...p.education, { institution: "", degree: "", end: null, grade: null }])}>
          {p.education.map((x, i) => (
            <Item key={i} onRemove={() => removeAt("education", i)}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Degree" value={x.degree} onChange={(v) => setAt("education", i, { degree: v })} />
                <TextField label="Institution" value={x.institution} onChange={(v) => setAt("education", i, { institution: v })} />
                <TextField label="End" value={x.end ?? ""} onChange={(v) => setAt("education", i, { end: v })} />
                <TextField label="Grade" value={x.grade ?? ""} onChange={(v) => setAt("education", i, { grade: v })} />
              </div>
            </Item>
          ))}
        </ListSection>

        <ListSection title="Skills" onAdd={() => set("skills", [...p.skills, { category: "", items: [] }])}>
          {p.skills.map((s, i) => (
            <Item key={i} onRemove={() => removeAt("skills", i)}>
              <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                <TextField label="Category" value={s.category} onChange={(v) => setAt("skills", i, { category: v })} />
                <CommaField label="Skills" value={s.items} onChange={(v) => setAt("skills", i, { items: v })} />
              </div>
            </Item>
          ))}
        </ListSection>

        <div className="p-4">
          <LinesField label="Certifications" value={p.certifications} onChange={(v) => set("certifications", v)} rows={2} />
        </div>

        <div className="flex items-center justify-between gap-3 bg-surface/60 px-4 py-3">
          <p className={cn("text-[12px]", error ? "text-terracotta-ink" : "text-ink-muted")}>{error ?? "Only confirmed fields are used in evaluations and chat."}</p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="rounded-input"
              disabled={pending}
              onClick={() =>
                draft
                  ? start(async () => {
                      await discardDraft();
                      router.refresh();
                    })
                  : onDone()
              }
            >
              {draft ? "Discard draft" : "Cancel"}
            </Button>
            <Button size="sm" className="rounded-input" disabled={pending} onClick={confirm}>
              {pending ? "Saving…" : "Confirm profile"}
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function ListSection({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <button type="button" onClick={onAdd} className="flex h-6 items-center gap-1 rounded-input px-2 text-[12px] text-ink-muted hover:bg-surface hover:text-ink">
          <Plus className="size-3" /> Add
        </button>
      </div>
      {children}
    </div>
  );
}

function Item({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="relative flex flex-col gap-3 rounded-input border border-hairline p-3 pr-9">
      <button type="button" onClick={onRemove} aria-label="Remove" className="absolute top-2 right-2 grid size-6 place-items-center rounded-input text-ink-muted hover:bg-terracotta-tint hover:text-terracotta-ink">
        <X className="size-3.5" />
      </button>
      {children}
    </div>
  );
}

/* ───────────── Targets ───────────── */

function TargetsForm({ initial }: { initial: Targets | null }) {
  const toast = useToast();
  const router = useRouter();
  const [t, setT] = useState<Targets>(initial ?? DEFAULT_TARGETS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Targets>(k: K, v: Targets[K]) => setT((x) => ({ ...x, [k]: v }));
  const num = (s: string) => (s.trim() === "" ? null : Math.max(0, Math.round(Number(s.replace(/[^\d.]/g, "")) || 0)));

  function save() {
    const out: Targets = {
      ...t,
      roles: t.roles.map((r) => ({ name: r.name.trim(), description: r.description.trim() })).filter((r) => r.name),
      locations: clean(t.locations),
      workAuthorization: clean(t.workAuthorization),
      dealBreakers: clean(t.dealBreakers),
      compensation: { ...t.compensation, currency: t.compensation.currency.trim().toUpperCase() },
    };
    start(async () => {
      const r = await saveTargets(out);
      if (!r.ok) return setError(r.error);
      setError(null);
      toast(r.message ?? "Saved.");
      router.refresh();
    });
  }

  const setRole = (i: number, v: Partial<Targets["roles"][number]>) => set("roles", t.roles.map((x, j) => (j === i ? { ...x, ...v } : x)));

  return (
    <Panel id="targets" title="Targets" description="What you're looking for. Target fit, level, logistics, pay and caps are scored against this.">
      <div className="flex flex-col divide-y divide-hairline">
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink">Target roles</p>
            {t.roles.length < 4 && (
              <button type="button" onClick={() => set("roles", [...t.roles, { name: "", description: "" }])} className="flex h-6 items-center gap-1 rounded-input px-2 text-[12px] text-ink-muted hover:bg-surface hover:text-ink">
                <Plus className="size-3" /> Add role
              </button>
            )}
          </div>
          {t.roles.map((r, i) => (
            <Item key={i} onRemove={() => set("roles", t.roles.length > 1 ? t.roles.filter((_, j) => j !== i) : [{ name: "", description: "" }])}>
              <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
                <TextField label="Role" value={r.name} placeholder="Backend engineer" onChange={(v) => setRole(i, { name: v })} />
                <TextField label="What it means to you" value={r.description} placeholder="APIs, data models, owning services in production" onChange={(v) => setRole(i, { description: v })} />
              </div>
            </Item>
          ))}
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Level">
            {(a) => (
              <Select {...a} value={t.level} onChange={(e) => set("level", e.target.value as Targets["level"])}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l[0].toUpperCase() + l.slice(1)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <CommaField label="Preferred locations" value={t.locations} onChange={(v) => set("locations", v)} placeholder="Remote, London, Berlin" />
          <CommaField label="Countries you can already work in" value={t.workAuthorization} onChange={(v) => set("workAuthorization", v)} placeholder="India, UK" />
          <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ink">
            <input type="checkbox" checked={t.relocate} onChange={(e) => set("relocate", e.target.checked)} className="size-4 accent-[var(--accent-strong)]" />
            Open to relocation
          </label>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-[100px_1fr_1fr]">
          <Field label="Currency">{(a) => <Input {...a} maxLength={3} value={t.compensation.currency} onChange={(e) => set("compensation", { ...t.compensation, currency: e.target.value })} />}</Field>
          <Field label="Floor (yearly)" hint="Below this is a no">
            {(a) => <Input {...a} inputMode="numeric" value={t.compensation.floor ?? ""} onChange={(e) => set("compensation", { ...t.compensation, floor: num(e.target.value) })} />}
          </Field>
          <Field label="Target (yearly)">
            {(a) => <Input {...a} inputMode="numeric" value={t.compensation.target ?? ""} onChange={(e) => set("compensation", { ...t.compensation, target: num(e.target.value) })} />}
          </Field>
        </div>

        <div className="p-4">
          <LinesField label="Deal-breakers" value={t.dealBreakers} onChange={(v) => set("dealBreakers", v)} hint="One per line. A posting that hits one is capped at 2.0." rows={3} />
        </div>

        <div className="flex items-center justify-between gap-3 bg-surface/60 px-4 py-3">
          <p className={cn("text-[12px]", error ? "text-terracotta-ink" : "text-ink-muted")}>{error ?? (initial ? "Saved targets apply to new evaluations." : "Not saved yet.")}</p>
          <Button size="sm" className="rounded-input" disabled={pending} onClick={save}>
            {pending ? "Saving…" : "Save targets"}
          </Button>
        </div>
      </div>
    </Panel>
  );
}
