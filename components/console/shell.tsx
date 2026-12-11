"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Compass, Inbox, Layers, Menu, PenSquare, Search, Settings, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { CommandPalette, type Command } from "@/components/ui/command-palette";
import { cn } from "@/lib/cn";
import { fade, spring } from "@/lib/design/motion";
import { signOutAction } from "@/lib/actions/auth";
import { NewEvaluationDialog } from "./new-evaluation";
import type { StatusKind } from "./status-icon";

export type ShellData = {
  counts: { all: number; active: number; needsInput: number; failed: number } & Record<"Strong apply" | "Apply" | "Consider" | "Skip", number>;
  setup: { resume: boolean; profile: boolean; targets: boolean; claude: boolean };
  usage: { evaluate: number; evaluateLimit: number; chat: number; chatLimit: number };
  /** Null when auth is off (single local user). */
  account: { name: string | null; email: string | null } | null;
};

type ConsoleCtx = { newEvaluation: (tab?: "paste" | "sheet") => void; openPalette: () => void };
const Ctx = createContext<ConsoleCtx | null>(null);
export function useConsole() {
  const c = use(Ctx);
  if (!c) throw new Error("useConsole must be used inside <ConsoleShell>");
  return c;
}

/** True when a key event comes from a text field (shortcuts must not fire while typing). */
export function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
}

function downloadExport() {
  const a = document.createElement("a");
  a.href = "/api/export";
  a.click();
}

const VIEWS: { key: string; label: string; kind: StatusKind }[] = [
  { key: "strong", label: "Strong apply", kind: "Strong apply" },
  { key: "apply", label: "Apply", kind: "Apply" },
  { key: "consider", label: "Consider", kind: "Consider" },
  { key: "skip", label: "Skip", kind: "Skip" },
];

export function ConsoleShell({ data, children }: { data: ShellData; children: ReactNode }) {
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newOpen, setNewOpen] = useState<false | "paste" | "sheet">(false);
  const [navOpen, setNavOpen] = useState(false);
  const gPressed = useRef(0);

  const newEvaluation = useCallback((tab: "paste" | "sheet" = "paste") => setNewOpen(tab), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey || newOpen || paletteOpen) return;
      const k = e.key.toLowerCase();
      if (k === "c") {
        e.preventDefault();
        setNewOpen("paste");
      } else if (k === "/") {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (k === "g") {
        gPressed.current = Date.now();
      } else if (Date.now() - gPressed.current < 900) {
        const to = { e: "/evaluations", r: "/related", p: "/profile", s: "/settings" }[k];
        if (to) {
          e.preventDefault();
          router.push(to);
        }
        gPressed.current = 0;
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, newOpen, paletteOpen]);

  const commands = useMemo<Command[]>(
    () => [
      { id: "new", group: "Actions", label: "New evaluation", hint: "C", run: () => setNewOpen("paste") },
      { id: "sheet", group: "Actions", label: "Upload a spreadsheet", hint: ".xlsx or .csv", run: () => setNewOpen("sheet") },
      { id: "resume", group: "Actions", label: "Upload a resume", hint: "PDF", run: () => router.push("/profile") },
      { id: "export", group: "Actions", label: "Export evaluations", hint: ".xlsx", run: () => downloadExport() },
      { id: "go-e", group: "Navigate", label: "Go to Evaluations", hint: "G E", run: () => router.push("/evaluations") },
      { id: "go-a", group: "Navigate", label: "Go to Needs attention", run: () => router.push("/evaluations?view=attention") },
      ...VIEWS.map((v) => ({ id: `view-${v.key}`, group: "Navigate", label: `View ${v.label}`, run: () => router.push(`/evaluations?view=${v.key}`) })),
      { id: "go-r", group: "Navigate", label: "Go to Related jobs", hint: "G R", run: () => router.push("/related") },
      { id: "go-p", group: "Navigate", label: "Go to Profile", hint: "G P", run: () => router.push("/profile") },
      { id: "go-s", group: "Navigate", label: "Go to Settings", hint: "G S", run: () => router.push("/settings") },
    ],
    [router],
  );

  const ctx = useMemo(() => ({ newEvaluation, openPalette: () => setPaletteOpen(true) }), [newEvaluation]);

  const sidebar = <Sidebar data={data} onSearch={() => setPaletteOpen(true)} onNew={() => setNewOpen("paste")} />;

  return (
    <Ctx value={ctx}>
      <div data-console className="flex h-dvh flex-col bg-surface text-ink min-[900px]:flex-row">
        {/* Mobile top bar */}
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-3 min-[900px]:hidden">
          <button type="button" onClick={() => setNavOpen(true)} className="grid size-8 place-items-center rounded-input text-ink-muted hover:bg-surface-raised" aria-label="Open navigation">
            <Menu className="size-4" />
          </button>
          <Link href="/evaluations" className="flex items-center gap-2 no-underline">
            <LogoMark className="size-5" />
            <span className="text-[13px] font-semibold text-ink">Leap</span>
          </Link>
          <button type="button" onClick={() => setNewOpen("paste")} className="grid size-8 place-items-center rounded-input text-ink-muted hover:bg-surface-raised" aria-label="New evaluation">
            <PenSquare className="size-4" />
          </button>
        </div>

        <aside className="hidden w-[220px] shrink-0 min-[900px]:flex">{sidebar}</aside>

        <AnimatePresence>
          {navOpen && (
            <>
              <motion.div className="fixed inset-0 z-40 bg-scrim min-[900px]:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} onClick={() => setNavOpen(false)} />
              <motion.aside
                className="fixed inset-y-0 left-0 z-50 flex w-[264px] bg-surface shadow-overlay min-[900px]:hidden"
                onClickCapture={(e) => (e.target as HTMLElement).closest("a") && setNavOpen(false)}
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={spring}
              >
                <button type="button" onClick={() => setNavOpen(false)} className="absolute top-3 right-3 grid size-7 place-items-center rounded-input text-ink-muted hover:bg-surface-raised" aria-label="Close navigation">
                  <X className="size-4" />
                </button>
                {sidebar}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-surface-raised min-[900px]:my-2 min-[900px]:mr-2 min-[900px]:overflow-hidden min-[900px]:rounded-card min-[900px]:shadow-[0_0_0_1px_var(--hairline),0_1px_3px_rgba(20,22,26,0.04)]">
          {children}
        </main>
      </div>
      <CommandPalette commands={commands} open={paletteOpen} onOpenChange={setPaletteOpen} />
      <NewEvaluationDialog open={newOpen} onClose={() => setNewOpen(false)} setup={data.setup} />
    </Ctx>
  );
}

function NavItem({ href, icon, label, count, active }: { href: string; icon: ReactNode; label: string; count?: number; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-7 items-center gap-2 rounded-input px-2 text-[13px] no-underline transition-colors duration-[100ms]",
        active ? "bg-hairline text-ink" : "text-ink-muted hover:bg-hairline/70 hover:text-ink",
      )}
    >
      <span className="grid size-4 place-items-center [&>svg]:size-[15px] [&>svg]:stroke-[1.75]">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {count != null && count > 0 && <span className="text-[12px] text-ink-muted tabular-nums">{count}</span>}
    </Link>
  );
}

function Sidebar({ data, onSearch, onNew }: { data: ShellData; onSearch: () => void; onNew: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const inbox = pathname === "/evaluations" && params.get("view") === "attention";
  const [menu, setMenu] = useState(false);
  const steps = [data.setup.resume, data.setup.profile, data.setup.targets, data.setup.claude];
  const done = steps.filter(Boolean).length;
  const attention = data.counts.needsInput + data.counts.failed;
  const left = data.usage.evaluateLimit - data.usage.evaluate;
  const nearLimit = left <= Math.ceil(data.usage.evaluateLimit * 0.2);

  return (
    <div className="flex w-full flex-col gap-5 px-2.5 py-2.5">
      <div className="flex items-center gap-0.5">
        <div className="relative min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            className="flex h-7 max-w-full items-center gap-2 rounded-input px-1.5 text-left hover:bg-hairline/70"
          >
            <LogoMark className="size-[18px] shrink-0" />
            <span className="truncate text-[13px] font-semibold text-ink">Leap</span>
            <ChevronDown className="size-3 shrink-0 text-ink-muted" />
          </button>
          <AnimatePresence>
            {menu && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={fade}
                className="absolute top-8 left-0 z-30 flex w-56 flex-col rounded-card bg-surface-raised p-1 shadow-overlay"
                onMouseLeave={() => setMenu(false)}
              >
                {data.account && (
                  <div className="mb-1 border-b border-hairline px-2 pt-1 pb-2">
                    <div className="truncate text-[13px] text-ink">{data.account.name ?? "Signed in"}</div>
                    <div className="truncate text-[12px] text-ink-muted">{data.account.email}</div>
                  </div>
                )}
                <MenuLink href="/settings">Settings</MenuLink>
                <MenuLink href="/api/export" plain>
                  Export all (.xlsx)
                </MenuLink>
                <MenuLink href="/">Landing page</MenuLink>
                {data.account && (
                  <form action={signOutAction} className="mt-1 border-t border-hairline pt-1">
                    <button type="submit" className="h-7 w-full rounded-input px-2 text-left text-[13px] text-ink hover:bg-hairline/70">
                      Log out
                    </button>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button type="button" onClick={onSearch} className="grid size-7 place-items-center rounded-input text-ink-muted hover:bg-hairline/70 hover:text-ink" aria-label="Search (⌘K)" title="Search  ⌘K">
          <Search className="size-[15px]" />
        </button>
        <button
          type="button"
          onClick={onNew}
          className="grid size-7 place-items-center rounded-full bg-surface-raised text-ink shadow-[0_0_0_1px_var(--hairline-strong),0_1px_2px_rgba(0,0,0,0.06)] hover:text-ink"
          aria-label="New evaluation (C)"
          title="New evaluation  C"
        >
          <PenSquare className="size-[14px]" />
        </button>
      </div>

      <nav aria-label="Main" className="flex flex-col gap-px">
        {attention > 0 && (
          <NavItem href="/evaluations?view=attention" icon={<Inbox />} label="Needs attention" count={attention} active={inbox} />
        )}
        <NavItem href="/evaluations" icon={<Layers />} label="Evaluations" active={pathname.startsWith("/evaluations") && !inbox} />
        <NavItem href="/related" icon={<Compass />} label="Related jobs" active={pathname.startsWith("/related")} />
      </nav>

      <div className="flex flex-col gap-px">
        <p className="px-2 pb-1 text-[12px] text-ink-muted">Account</p>
        <NavItem href="/profile" icon={<UserRound />} label="Profile & targets" active={pathname.startsWith("/profile")} />
        <NavItem href="/settings" icon={<Settings />} label="Settings" active={pathname.startsWith("/settings")} />
      </div>

      <div className="mt-auto flex flex-col gap-1">
        {done < steps.length && (
          <Link href="/profile" className="flex h-7 items-center gap-2 rounded-input px-2 text-[12px] text-ink-muted no-underline hover:bg-hairline/70 hover:text-ink">
            <ProgressRing value={done / steps.length} />
            <span className="flex-1">Finish setup</span>
            <span className="tabular text-[11px]">
              {done}/{steps.length}
            </span>
          </Link>
        )}
        {nearLimit && (
          <Link href="/settings" className="flex h-7 items-center gap-2 rounded-input px-2 text-[12px] text-ochre-ink no-underline hover:bg-hairline/70">
            <span className="tabular">{Math.max(0, left)}</span> evaluations left today
          </Link>
        )}
      </div>
    </div>
  );
}

function MenuLink({ href, plain, children }: { href: string; plain?: boolean; children: ReactNode }) {
  const cls = "flex h-7 items-center rounded-input px-2 text-[13px] text-ink no-underline hover:bg-hairline/70";
  return plain ? (
    <a href={href} className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

function ProgressRing({ value }: { value: number }) {
  const c = 2 * Math.PI * 5.5;
  return (
    <svg viewBox="0 0 14 14" aria-hidden className="size-3.5 -rotate-90">
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--hairline-strong)" strokeWidth="1.5" />
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--accent-strong)" strokeWidth="1.5" strokeDasharray={`${c * value} ${c}`} strokeLinecap="round" />
    </svg>
  );
}
