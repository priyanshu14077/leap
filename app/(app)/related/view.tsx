"use client";

import { ArrowUpRight, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { PageHeader } from "@/components/console/page-header";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { addCompany, evaluatePosting, removeCompany } from "@/lib/actions/watchlist";
import { cn } from "@/lib/cn";

export type RelatedPosting = {
  id: string;
  companyId: string;
  company: string;
  title: string;
  location: string;
  url: string;
  postedAt: string | null;
  score: number;
  matched: string[];
  evaluationId: string | null;
};
type Company = { id: string; name: string; ats: string; slug: string; open: number; recent: number; error: string | null };

const ago = (iso: string | null) => {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "1d" : days < 30 ? `${days}d` : `${Math.floor(days / 30)}mo`;
};

export function RelatedView({
  postings,
  companies,
  hasTargets,
  days,
  olderHidden,
  undatedHidden,
}: {
  postings: RelatedPosting[];
  companies: Company[];
  hasTargets: boolean;
  days: number;
  olderHidden: number;
  undatedHidden: number;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const shown = useMemo(() => (filter ? postings.filter((p) => p.companyId === filter) : postings), [postings, filter]);

  return (
    <>
      <PageHeader
        title={
          <>
            Related jobs <span className="tabular text-[12px] font-normal text-ink-muted">{shown.length}</span>
            <span className="ml-2 rounded-pill border border-hairline px-2 py-0.5 text-[11px] font-normal text-ink-muted">Posted in the last {days} days</span>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <div className="min-w-0 flex-1 lg:overflow-y-auto">
          {companies.length === 0 ? (
            <Empty title="Follow a few companies." body="Add a Greenhouse, Lever or Ashby board on the right. Leap pulls their open roles and ranks them against your target roles, no AI calls involved." />
          ) : !hasTargets ? (
            <Empty title="Set your target roles first." body="Related jobs are ranked by keyword overlap with your target roles." link={{ href: "/profile#targets", label: "Set targets" }} />
          ) : shown.length === 0 ? (
            <Empty
              title={`Nothing new in the last ${days} days.`}
              body={`No role posted in the last ${days} days shares enough keywords with your target roles.${olderHidden ? ` ${olderHidden} older postings are hidden.` : ""} Try broader role descriptions, or follow more companies.`}
            />
          ) : (
            <>
              <ul>
                {shown.map((p) => (
                  <PostingRow key={`${p.companyId}-${p.id}`} p={p} />
                ))}
              </ul>
              {(olderHidden > 0 || undatedHidden > 0) && (
                <p className="px-6 py-4 text-[12px] text-ink-muted">
                  {olderHidden > 0 && `${olderHidden} postings older than ${days} days hidden. `}
                  {undatedHidden > 0 && `${undatedHidden} with no publish date hidden.`}
                </p>
              )}
            </>
          )}
        </div>

        <aside className="shrink-0 border-t border-hairline bg-surface/60 lg:w-[300px] lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-[13px] font-semibold text-ink">Watchlist</h2>
              <p className="text-[12px] text-ink-muted">Public job boards only. Refreshed hourly; only roles posted in the last week are shown.</p>
            </div>
            <AddCompany />
            {companies.length > 0 && (
              <ul className="flex flex-col gap-px">
                <li>
                  <button
                    type="button"
                    onClick={() => setFilter(null)}
                    className={cn("flex h-8 w-full items-center rounded-input px-2 text-left text-[13px]", filter === null ? "bg-hairline text-ink" : "text-ink-muted hover:bg-hairline/60")}
                  >
                    All companies
                  </button>
                </li>
                {companies.map((c) => (
                  <CompanyRow key={c.id} c={c} active={filter === c.id} onSelect={() => setFilter(filter === c.id ? null : c.id)} />
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

function PostingRow({ p }: { p: RelatedPosting }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <li className="group flex min-h-12 items-center gap-3 border-b border-hairline px-4 py-2 hover:bg-surface">
      <span className="flex w-12 shrink-0 flex-col gap-1" title={`Matched: ${p.matched.join(", ")}`}>
        <span className="tabular text-[12px] font-medium text-ink">{p.score}%</span>
        <span className="h-1 overflow-hidden rounded-full bg-hairline">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(6, p.score)}%` }} />
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="flex min-w-0 items-center gap-1 text-[13px] font-medium text-ink no-underline hover:underline">
          <span className="truncate">{p.title}</span>
          <ArrowUpRight aria-hidden className="size-3 shrink-0 text-ink-muted" />
        </a>
        <span className="truncate text-[12px] text-ink-muted">{[p.company, p.location].filter(Boolean).join(" · ")}</span>
      </div>
      <span className="tabular hidden w-10 text-right text-[12px] text-ink-muted sm:block">{ago(p.postedAt)}</span>
      {p.evaluationId ? (
        <Link href={`/evaluations/${p.evaluationId}`} className="flex h-7 w-24 items-center justify-center rounded-input text-[12px] font-medium text-accent-strong no-underline hover:bg-accent-tint">
          View verdict
        </Link>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          className="w-24 rounded-input"
          onClick={() =>
            start(async () => {
              const r = await evaluatePosting(p.companyId, p.id);
              if (r.ok && r.data) router.push(`/evaluations/${r.data.id}`);
              else if (!r.ok) toast(r.error, "error");
            })
          }
        >
          {pending ? "Queuing…" : "Evaluate"}
        </Button>
      )}
    </li>
  );
}

function CompanyRow({ c, active, onSelect }: { c: Company; active: boolean; onSelect: () => void }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <li className={cn("group flex h-8 items-center gap-2 rounded-input px-2", active ? "bg-hairline" : "hover:bg-hairline/60")}>
      <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <span className="truncate text-[13px] text-ink">{c.name}</span>
        <span className="shrink-0 rounded-[3px] bg-surface px-1 text-[10px] text-ink-muted capitalize">{c.ats}</span>
      </button>
      {c.error ? (
        <span className="text-[11px] text-terracotta-ink" title={c.error}>
          error
        </span>
      ) : (
        <span className="tabular text-[11px] text-ink-muted" title={`${c.recent} new this week · ${c.open} open`}>
          {c.recent}/{c.open}
        </span>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            await removeCompany(c.id);
            router.refresh();
          })
        }
        aria-label={`Remove ${c.name}`}
        className="grid size-5 place-items-center rounded-[4px] text-ink-muted opacity-0 group-hover:opacity-100 hover:text-terracotta-ink focus-visible:opacity-100"
      >
        <Trash2 className="size-3" />
      </button>
    </li>
  );
}

function AddCompany() {
  const toast = useToast();
  const [state, action, pending] = useActionState(addCompany, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      toast(state.message ?? "Added.");
      formRef.current?.reset();
    }
  }, [state, toast]);
  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <input
        name="board"
        required
        placeholder="jobs.ashbyhq.com/kernel"
        aria-label="Board URL"
        className="h-8 rounded-input border border-hairline bg-surface-raised px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-hairline-strong focus:shadow-focus"
      />
      <div className="flex gap-2">
        <input
          name="name"
          placeholder="Display name (optional)"
          aria-label="Company name"
          className="h-8 min-w-0 flex-1 rounded-input border border-hairline bg-surface-raised px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-hairline-strong focus:shadow-focus"
        />
        <Button type="submit" size="sm" disabled={pending} className="h-8 rounded-input">
          <Plus className="size-3.5" /> {pending ? "Checking…" : "Add"}
        </Button>
      </div>
      {state && !state.ok && <p className="text-[12px] text-terracotta-ink">{state.error}</p>}
      <p className="text-[11px] leading-[15px] text-ink-muted">Paste a boards.greenhouse.io, jobs.lever.co or jobs.ashbyhq.com URL.</p>
    </form>
  );
}

function Empty({ title, body, link }: { title: string; body: string; link?: { href: string; label: string } }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-2 px-6 py-20">
      <h2 className="text-[15px] leading-[22px] font-semibold text-ink">{title}</h2>
      <p className="text-body text-ink-muted">{body}</p>
      {link && (
        <Link href={link.href} className="mt-2 text-ui font-medium text-accent-strong">
          {link.label} →
        </Link>
      )}
    </div>
  );
}
