import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const CAREER_OPS = "https://github.com/career-ops-hq/career-ops";

/** "• Label" in mono, above every section heading. */
export function Eyebrow({ children, onPhoto }: { children: ReactNode; onPhoto?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-mono text-[12px] tracking-[0.02em]", onPhoto ? "text-on-accent/80" : "text-ink-muted")}>
      <span aria-hidden className={cn("size-1.5 rounded-full", onPhoto ? "bg-on-accent" : "bg-accent")} />
      {children}
    </span>
  );
}

/** Two-tone heading: the first part in ink, the rest muted. */
export function SectionHeading({
  eyebrow,
  strong,
  soft,
  as: Tag = "h2",
  className,
}: {
  eyebrow?: string;
  strong: string;
  soft: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <Tag className="max-w-3xl text-[32px] leading-[38px] font-normal tracking-[-0.02em] text-balance sm:text-[44px] sm:leading-[50px]">
        <span className="text-ink">{strong}</span> <span className="text-ink-muted">{soft}</span>
      </Tag>
    </div>
  );
}

type Tone = "photo" | "paper";

const segBase =
  "inline-flex h-10 items-center gap-2 px-4 font-mono text-[12px] font-medium tracking-[0.08em] uppercase no-underline " +
  "transition-colors duration-[120ms] focus-visible:shadow-focus focus-visible:relative";

const segTone: Record<Tone, { primary: string; secondary: string }> = {
  photo: {
    primary: "bg-surface-raised text-ink hover:bg-surface",
    secondary: "bg-ink/40 text-on-accent backdrop-blur-md hover:bg-ink/55",
  },
  paper: {
    primary: "bg-accent-strong text-on-accent hover:bg-accent-deep",
    secondary: "bg-surface-raised text-ink hover:bg-surface",
  },
};

export type SegItem = { label: string; href: string; external?: boolean; primary?: boolean };

/** Joined buttons: [PRIMARY >][SECONDARY >]. */
export function ButtonGroup({ items, tone = "paper", className }: { items: SegItem[]; tone?: Tone; className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex overflow-hidden rounded-input border",
        tone === "photo" ? "border-on-accent/25" : "border-hairline-strong",
        className,
      )}
    >
      {items.map((it, i) => {
        const cls = cn(
          segBase,
          it.primary ? segTone[tone].primary : segTone[tone].secondary,
          i > 0 && (tone === "photo" ? "border-l border-on-accent/25" : "border-l border-hairline-strong"),
        );
        const inner = (
          <>
            {it.label}
            <ChevronRight aria-hidden className="size-3.5" />
          </>
        );
        return it.external ? (
          <a key={it.label} href={it.href} target="_blank" rel="noopener noreferrer nofollow" className={cls}>
            {inner}
          </a>
        ) : (
          <Link key={it.label} href={it.href} className={cls}>
            {inner}
          </Link>
        );
      })}
    </div>
  );
}

/** Bordered frame with a softened photo behind a floating product mock. */
export function PhotoFrame({ src, children, className, tall }: { src: string; children: ReactNode; className?: string; tall?: boolean }) {
  return (
    <div
      className={cn(
        "relative isolate flex items-center justify-center overflow-hidden rounded-input border border-hairline p-6",
        tall ? "min-h-[440px]" : "aspect-[4/3]",
        className,
      )}
    >
      <Image src={src} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-canvas/45" />
      {children}
    </div>
  );
}

/** The floating UI card that sits inside a PhotoFrame. */
export function MockCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-full max-w-[400px] rounded-card border border-hairline bg-surface-raised/95 p-4 shadow-overlay backdrop-blur-sm", className)}>
      {children}
    </div>
  );
}
