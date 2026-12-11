import { cn } from "@/lib/cn";

/**
 * The Leap mark: a lowercase "l" whose stroke carries on into a jump and lands.
 * `tone="plain"` draws it in currentColor without the tile (for use on photos or dark fills).
 */
export function LogoMark({ className, tone = "tile" }: { className?: string; tone?: "tile" | "plain" }) {
  const tile = tone === "tile";
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-6 shrink-0", className)}>
      {tile && <rect width="32" height="32" rx="8" fill="var(--accent-strong)" />}
      <path d="M8 8V24H13" fill="none" stroke={tile ? "var(--surface-raised)" : "currentColor"} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 24C15 13 21 11 24 15" fill="none" stroke={tile ? "var(--surface-raised)" : "currentColor"} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24.5" cy="15.5" r="2.2" fill={tile ? "var(--canvas)" : "currentColor"} />
    </svg>
  );
}

/** Mark plus the serif wordmark. */
export function Logo({ className, tone = "tile" }: { className?: string; tone?: "tile" | "plain" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark tone={tone} />
      <span className="font-serif text-[24px] leading-none tracking-[-0.01em]">leap</span>
      <span className="sr-only">Leap</span>
    </span>
  );
}
