"use client";

import { ChevronRight } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { CAREER_OPS } from "./primitives";

const LINKS = [
  { label: "Overview", href: "#overview" },
  { label: "Use cases", href: "#use-cases" },
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

/** Fixed nav. Light-on-photo over the hero, ink-on-paper once the hero has scrolled away. */
export function SiteNav() {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > window.innerHeight - 96);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const seg = cn(
    "flex h-8 items-center px-3.5 font-mono text-[11px] font-medium tracking-[0.04em] no-underline transition-colors duration-[120ms]",
    solid ? "text-ink hover:bg-surface" : "text-on-accent hover:bg-ink/30",
  );
  const group = cn(
    "flex overflow-hidden rounded-input border backdrop-blur-md transition-colors duration-[120ms]",
    solid ? "border-hairline-strong bg-surface-raised/80 divide-x divide-hairline-strong" : "border-on-accent/20 bg-ink/35 divide-x divide-on-accent/20",
  );

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-[120ms]",
        solid ? "border-b border-hairline bg-canvas/85 backdrop-blur-md" : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" className={cn("flex items-center gap-2 font-mono text-[15px] font-medium tracking-[0.04em] uppercase no-underline", solid ? "text-ink" : "text-on-accent")}>
          <LogoMark tone={solid ? "tile" : "plain"} className="size-6" />
          <span className="font-serif text-[24px] normal-case tracking-[-0.01em]">leap</span>
        </a>
        <div className="flex items-center gap-4">
          <nav aria-label="Sections" className={cn(group, "hidden md:flex")}>
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className={seg}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className={group}>
            <Link
              href="/evaluations"
              className={cn(
                "flex h-8 items-center gap-1.5 px-3.5 font-mono text-[11px] font-semibold tracking-[0.04em] no-underline transition-colors duration-[120ms]",
                solid ? "bg-accent-strong text-on-accent hover:bg-accent-deep" : "bg-surface-raised text-ink hover:bg-surface",
              )}
            >
              Open console <ChevronRight aria-hidden className="size-3" />
            </Link>
            <a href={CAREER_OPS} target="_blank" rel="noopener noreferrer nofollow" className={cn(seg, "hidden uppercase sm:flex")}>
              Method
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
