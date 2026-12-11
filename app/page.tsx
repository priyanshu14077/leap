import { BadgeCheck, Clock, FileSpreadsheet, Gauge, Quote, ShieldAlert, Target, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Faq, Stepper, UseCaseTabs } from "@/components/landing/interactive";
import { ChatMock, PasteMock, PipelineMock, PlanMock, SheetMock, UploadMock, VerdictMock, WatchMock } from "@/components/landing/mocks";
import { PHOTOS } from "@/components/landing/photos";
import { ButtonGroup, CAREER_OPS, Eyebrow, PhotoFrame, SectionHeading } from "@/components/landing/primitives";
import { Reveal } from "@/components/landing/reveal";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteNav } from "@/components/landing/site-nav";

const SOURCES = ["Resume PDF", "Pasted postings", "XLSX & CSV", "Greenhouse", "Lever", "Ashby"];

const OVERVIEW: { title: string; body: string; mock: ReactNode; photo: string }[] = [
  {
    title: "Read, not skimmed",
    body: "Every posting is broken into requirements and checked against your confirmed profile, one by one.",
    mock: <PipelineMock />,
    photo: PHOTOS.leaves,
  },
  {
    title: "A verdict you can defend",
    body: "Six weighted scores, hard caps for missing critical skills, and one plain sentence on why.",
    mock: <VerdictMock />,
    photo: PHOTOS.greenHills,
  },
  {
    title: "A plan, not a pep talk",
    body: "What to lead with, what to learn and what to ask the recruiter, tied to the gaps that matter.",
    mock: <PlanMock />,
    photo: PHOTOS.forestPath,
  },
];

const BENEFITS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <Clock />, title: "Evenings returned", body: "Triage a week of postings in minutes, not a weekend." },
  { icon: <Quote />, title: "Evidence, quoted", body: "Every claim links to a line in your resume or the posting." },
  { icon: <Target />, title: "Honest caps", body: "A missing must-have holds the score down, whatever else fits." },
  { icon: <ShieldAlert />, title: "Posting guard", body: "Instructions hidden in a posting are flagged, never followed." },
  { icon: <Gauge />, title: "Daily limits", body: "Fixed daily caps keep the cost of every run predictable." },
  { icon: <Trash2 />, title: "Yours to delete", body: "One button removes your resume, profile and every evaluation." },
];

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "What exactly does Leap do?",
    a: "It reads your resume once, builds a profile you confirm, then scores each job posting you give it on six weighted dimensions and returns a decision: Strong apply, Apply, Consider or Skip, with the reasons.",
  },
  {
    q: "Where does the evaluation method come from?",
    a: (
      <>
        It adapts the open-source{" "}
        <a href={CAREER_OPS} target="_blank" rel="noopener noreferrer nofollow" className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink">
          career-ops
        </a>{" "}
        method: requirement extraction, evidence matching, weighted scoring and caps.
      </>
    ),
  },
  {
    q: "Will it invent experience I don't have?",
    a: "No. Scores are grounded only in your confirmed profile. When evidence is missing, the verdict says so and the gap shows up in your plan.",
  },
  {
    q: "Which job sources does it support?",
    a: "Pasted posting text, XLSX or CSV spreadsheets of postings, and public job boards on Greenhouse, Lever and Ashby for your watchlist. LinkedIn and scraping are deliberately out of scope.",
  },
  {
    q: "How is my data handled?",
    a: "Your resume and postings are sent to Anthropic's API for evaluation and stored only in this app's database. You can delete all of it from Settings at any time.",
  },
  {
    q: "Is there a limit?",
    a: "Yes: 20 evaluations and 100 chat messages per day, so a runaway batch can't run up the bill.",
  },
];

export default function Landing() {
  return (
    <div id="top" className="bg-canvas text-ink">
      <SiteNav />

      {/* ───────── Hero ───────── */}
      <section className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden">
        <Image src={PHOTOS.highlands} alt="" fill preload fetchPriority="high" sizes="100vw" className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(28,36,27,0.55)_0%,rgba(28,36,27,0.15)_35%,rgba(28,36,27,0.55)_70%,rgba(28,36,27,0.88)_100%)]" />
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-5 pt-32 pb-10 sm:px-8 sm:pb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-2xl flex-col items-start gap-6">
            <Eyebrow onPhoto>Resume-grounded job triage</Eyebrow>
            <h1 className="text-[44px] leading-[48px] font-normal tracking-[-0.025em] text-balance text-on-accent sm:text-[64px] sm:leading-[68px]">
              Know which jobs are worth your evening.
            </h1>
            <p className="max-w-[440px] text-body text-on-accent/80">
              Upload your resume once, paste or upload job postings, and get a scored, honest verdict for each one, grounded
              only in what your resume says.
            </p>
            <ButtonGroup
              tone="photo"
              items={[
                { label: "Open the console", href: "/evaluations", primary: true },
                { label: "How it works", href: "#how-it-works" },
              ]}
            />
          </div>
          <div className="flex flex-col gap-2 lg:items-end">
            <span className="font-mono text-[12px] text-on-accent/70">Reads from</span>
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-ui text-on-accent lg:justify-end">
              {SOURCES.map((s, i) => (
                <li key={s} className="flex items-center gap-3">
                  {i > 0 && <span aria-hidden className="text-on-accent/40">/</span>}
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <main>
        {/* ───────── Overview ───────── */}
        <section id="overview" className="mx-auto max-w-[1440px] scroll-mt-16 px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <SectionHeading eyebrow="Introducing Leap" strong="An honest read" soft="on every job posting." />
          </Reveal>
          <div className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-6">
            {OVERVIEW.map((o, i) => (
              <Reveal key={o.title} delay={i * 0.06} className="flex flex-col gap-5">
                <PhotoFrame src={o.photo} className="min-h-[300px]">
                  {o.mock}
                </PhotoFrame>
                <h3 className="font-mono text-[17px] font-medium text-ink">{o.title}</h3>
                <p className="max-w-sm text-body text-ink-muted">{o.body}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ───────── Use cases ───────── */}
        <section id="use-cases" className="mx-auto max-w-[1440px] scroll-mt-16 px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <SectionHeading eyebrow="Use cases" strong="One resume," soft="every posting you're weighing." />
          </Reveal>
          <Reveal className="mt-14">
            <UseCaseTabs
              cases={[
                { key: "paste", label: "Paste a posting", title: "Drop in any job description and get a verdict before the tab goes stale.", photo: PHOTOS.leaves, mock: <PasteMock /> },
                { key: "sheet", label: "Spreadsheet batch", title: "Upload a sheet of saved postings and watch each row resolve to a score.", photo: PHOTOS.greenHills, mock: <SheetMock /> },
                { key: "watch", label: "Company watchlist", title: "Follow companies on Greenhouse, Lever and Ashby, and see new roles ranked by fit.", photo: PHOTOS.forestPath, mock: <WatchMock /> },
                { key: "chat", label: "Ask about a verdict", title: "Question any score, then draft answers grounded in the same evidence.", photo: PHOTOS.highlands, mock: <ChatMock /> },
              ]}
            />
          </Reveal>
        </section>

        {/* ───────── How it works ───────── */}
        <section id="how-it-works" className="mx-auto max-w-[1440px] scroll-mt-16 px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <SectionHeading eyebrow="How it works" strong="One resume to begin," soft="three steps to a verdict." />
          </Reveal>
          <Reveal className="mt-14">
            <Stepper
              steps={[
                { title: "Upload", body: "Drop in your resume PDF. Leap drafts a profile and you confirm every line.", icon: <Upload />, mock: <UploadMock />, photo: PHOTOS.greenHills },
                { title: "Evaluate", body: "Paste postings or upload a sheet. Each one is scored on six weighted dimensions.", icon: <FileSpreadsheet />, mock: <PipelineMock />, photo: PHOTOS.leaves },
                { title: "Decide", body: "Read the verdict, follow the plan, and ask questions until you're sure.", icon: <BadgeCheck />, mock: <VerdictMock />, photo: PHOTOS.forestPath },
              ]}
            />
          </Reveal>
        </section>

        {/* ───────── Benefits ───────── */}
        <section className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 sm:py-32">
          <Reveal>
            <SectionHeading eyebrow="Benefits" strong="A second reader" soft="for every application." />
          </Reveal>
          <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={(i % 3) * 0.05}>
                <article className="flex h-full flex-col gap-4 rounded-input border border-hairline bg-surface-raised p-7 transition-colors duration-[120ms] hover:border-hairline-strong">
                  <span aria-hidden className="grid size-12 place-items-center rounded-full border border-hairline-strong text-accent-strong [&>svg]:size-5">
                    {b.icon}
                  </span>
                  <h3 className="mt-3 font-mono text-[15px] font-semibold text-ink">{b.title}</h3>
                  <p className="max-w-xs text-ui text-ink-muted">{b.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ───────── FAQ ───────── */}
        <section id="faq" className="mx-auto grid max-w-[1440px] grid-cols-1 scroll-mt-16 gap-12 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[1fr_1.1fr]">
          <Reveal className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
            <SectionHeading eyebrow="FAQ" strong="Questions answered," soft="before you upload." />
            <p className="max-w-sm text-body text-ink-muted">
              Everything you need to know before your first evaluation. Curious about the scoring? Read the{" "}
              <a href={CAREER_OPS} target="_blank" rel="noopener noreferrer nofollow" className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink">
                method
              </a>
              .
            </p>
          </Reveal>
          <Reveal>
            <Faq items={FAQ} />
          </Reveal>
        </section>

        {/* ───────── Final CTA ───────── */}
        <section className="mx-auto max-w-[1440px] px-5 pb-24 sm:px-8 sm:pb-32">
          <Reveal>
            <div className="relative isolate flex min-h-[520px] flex-col items-center justify-center gap-6 overflow-hidden rounded-input border border-hairline px-6 py-20 text-center">
              <Image src={PHOTOS.highlands} alt="" fill sizes="(min-width: 1440px) 1376px, 100vw" className="-z-20 object-cover" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-ink/60" />
              <Eyebrow onPhoto>Begin now</Eyebrow>
              <h2 className="max-w-2xl text-[36px] leading-[42px] font-normal tracking-[-0.025em] text-balance sm:text-[56px] sm:leading-[62px]">
                <span className="text-on-accent">Ready for an</span> <span className="text-on-accent/65">honest read?</span>
              </h2>
              <p className="max-w-lg text-body text-on-accent/80">
                Upload your resume, paste the posting you keep coming back to, and find out whether it&rsquo;s worth your
                evening.
              </p>
              <ButtonGroup
                tone="photo"
                className="mt-2"
                items={[
                  { label: "Open the console", href: "/evaluations", primary: true },
                  { label: "Read the method", href: CAREER_OPS, external: true },
                ]}
              />
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export const metadata = { title: "Leap: an honest read on every job posting" };
