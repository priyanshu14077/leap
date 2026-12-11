import { ArrowUpRight } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import Link from "next/link";
import { CAREER_OPS } from "./primitives";

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: "Console",
    links: [
      { label: "Evaluations", href: "/evaluations" },
      { label: "Related jobs", href: "/related" },
      { label: "Profile", href: "/profile" },
      { label: "Settings", href: "/settings" },
    ],
  },
  {
    title: "Product",
    links: [
      { label: "Overview", href: "#overview" },
      { label: "Use cases", href: "#use-cases" },
      { label: "How it works", href: "#how-it-works" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "career-ops method", href: CAREER_OPS, external: true },
      { label: "Delete my data", href: "/settings" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline px-5 pt-16 pb-10 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
        <div className="flex max-w-sm flex-col gap-4">
          <span className="flex items-center gap-2 font-mono text-[15px] font-medium tracking-[0.04em] text-ink uppercase">
            <LogoMark className="size-6" /> <span className="font-serif text-[24px] normal-case tracking-[-0.01em]">leap</span>
          </span>
          <p className="text-body text-ink-muted">
            An honest read on every job posting, grounded only in what your resume says.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {COLUMNS.map((c) => (
            <div key={c.title} className="flex flex-col gap-4">
              <h3 className="font-mono text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">{c.title}</h3>
              <ul className="flex flex-col gap-3">
                {c.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-ui text-ink-muted no-underline hover:text-ink">
                        {l.label} <ArrowUpRight aria-hidden className="size-3.5" />
                      </a>
                    ) : l.href.startsWith("#") ? (
                      <a href={l.href} className="text-ui text-ink-muted no-underline hover:text-ink">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-ui text-ink-muted no-underline hover:text-ink">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-16 flex flex-col gap-3 border-t border-hairline pt-6 font-mono text-[12px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <p>Educational project. Resumes and job posts are processed by Anthropic&rsquo;s API.</p>
        <p className="flex items-center gap-2">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" />
          Daily limits: <span className="tabular">20</span> evaluations · <span className="tabular">100</span> chat messages
        </p>
      </div>
    </footer>
  );
}
