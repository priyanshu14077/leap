# Leap

Resume-grounded job triage. Upload your resume once, paste job postings or upload a spreadsheet of
them, and get a scored, honest verdict for each one, grounded only in what your resume says.

The evaluation method is adapted from the open-source project
[career-ops](https://github.com/career-ops-hq/career-ops).

Educational, non-commercial project. Resumes and job posts are processed by Anthropic's API.

## What it does

- **Profile.** Upload a resume PDF (5 MB, 6 pages max). Claude drafts a structured profile; you
  confirm every field. The confirmed profile is the only source of facts about you anywhere in the app.
- **Targets.** Up to four target roles, level, locations, work authorization, pay floor and target,
  and deal-breakers.
- **Evaluate.** Paste a posting (or a Greenhouse, Lever or Ashby posting link), or upload an
  `.xlsx`/`.csv` with `company, role, link, jd` columns (50 rows max). Each posting is scored on six
  weighted dimensions with hard caps and a decision: Strong apply, Apply, Consider or Skip.
- **Verdict.** Requirements matched against quoted profile evidence, strengths, gaps with honest
  mitigations, a tailoring plan, questions to ask, and a legitimacy read.
- **Chat.** Ask about any verdict. Answers may only use your confirmed profile.
- **Related jobs.** Follow public Greenhouse, Lever and Ashby boards. Only roles first published in
  the last 7 days are shown (boards are re-fetched hourly), ranked locally
  against your target roles (no AI calls).
- **Export.** Every evaluation as `.xlsx`, with your original spreadsheet columns kept.

## Run it locally

No external services are needed to explore the console. Without `DATABASE_URL`, Leap uses an
embedded Postgres in `.data/pglite`; without `AWS_ENDPOINT_URL_S3`, files go to `.data/blobs`;
without `NEON_AUTH_BASE_URL`, sign-in is off and everything belongs to one local user.

```bash
pnpm install
pnpm seed:demo        # optional: fictional profile + evaluations in every state
pnpm dev              # http://localhost:3000
```

To run real evaluations, add a key to `.env.local` and restart:

```bash
cp .env.example .env.local
# ANTHROPIC_API_KEY=...
```

`pnpm seed:demo` writes to the local embedded database only and refuses to run when
`DATABASE_URL` is set. Stop the dev server first (PGlite allows one process at a time).
`pnpm seed:demo --reset` wipes the local user's data before seeding.

### With Neon (database, auth and file storage)

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon Console → Connect → pooled connection string |
| `NEON_AUTH_BASE_URL` | Neon Console → Auth → Settings → Auth URL |
| `NEON_AUTH_COOKIE_SECRET` | You generate it: `openssl rand -base64 32` (same value in every environment) |
| `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Neon Object Storage (`neon deploy` writes them, or `neon credentials create --scope storage:read --scope storage:write`) |
| `S3_BUCKET` | Optional, defaults to `uploads` |

```bash
pnpm db:migrate     # creates Leap's tables next to Neon Auth's neon_auth schema
pnpm build && pnpm start
```

Console pages redirect to `/auth/sign-in` when signed out. Every page, route handler and server
action also checks the session itself (`lib/dal.ts`); the proxy check is only a convenience.
In production, add your site URL under Neon Console → Auth → Configuration → Domains.

If you run the server from a shell that sets `ANTHROPIC_BASE_URL` (some tools do), unset it, or
your key is sent to that proxy instead of Anthropic.

All environment variables are server-only. None may use the `NEXT_PUBLIC_` prefix.

## How scoring works

`lib/eval/rubric.md` is the cached system prompt for every evaluation. The model returns structured
output (`lib/eval/schema.ts`); `lib/eval/score.ts` then recomputes the weighted total, the caps and
the decision from the six scores and the requirement matches, and overrides the model when it
disagrees.

| Dimension | Weight |
|---|---|
| CV match | 0.35 |
| Target fit | 0.20 |
| Level fit | 0.15 |
| Logistics | 0.10 |
| Compensation | 0.10 |
| Legitimacy | 0.10 |

Caps: a missing stated critical requirement ≤ 3.4; two or more levels away ≤ 2.9; no work
authorization and no sponsorship ≤ 2.5; a deal-breaker ≤ 2.0. Bands: ≥ 4.5 Strong apply,
4.0–4.4 Apply, 3.0–3.9 Consider, < 3.0 Skip.

## Security

- **Prompt injection.** `postingGuard` (`lib/security/guard.ts`) runs on every JD, spreadsheet cell
  and ATS response: it strips hidden HTML, zero-width and bidi characters, and flags
  instruction-shaped text and look-alike letters. Flags count against legitimacy. Untrusted text is
  wrapped in tags the system prompt declares to be data. No model call has tools.
- **Outbound HTTP** goes only to the three ATS APIs, with URLs built from a validated slug.
- **Model output** is schema-validated and rendered as Markdown with raw HTML disabled and https-only links.
- **Limits.** 20 evaluations, 100 chat messages and 10 resume extractions per user per day.
  `CLAUDE_DISABLED=true` turns every Claude call off.
- **Data.** Every query is scoped to the user id; resumes are private and served through an
  ownership check. Settings → Delete my data removes everything.
- **Sign-in** is Neon Auth (email and password). Resumes live in a private Neon bucket and are
  only served through an ownership check.

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm lint` / `typecheck` / `test` | ESLint, `tsc --noEmit`, Vitest |
| `pnpm seed:demo` | Demo data in the local embedded database |
| `pnpm db:generate` | Generate SQL from `lib/db/schema.ts` into `drizzle/` |
| `pnpm db:migrate` | Apply migrations to `DATABASE_URL` |

## Keyboard

`C` new evaluation · `⌘K` or `/` command palette · `J`/`K` move · `Enter` open · `X` select ·
`F` filter · `Esc` close · `G` then `E`/`R`/`P`/`S` to jump.

## Design

Every colour, type size, radius and shadow is a token in `app/globals.css`; `/design` shows each
component in every state. `lib/design/contrast.test.ts` checks text/background pairs against WCAG AA.
