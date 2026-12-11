import { z } from "zod";
import { DECISIONS } from "./decision";

const score = z.number().describe("1.0 to 5.0 in steps of 0.1");

export const RequirementSchema = z.object({
  text: z.string(),
  importance: z.enum(["critical", "high", "preferred"]),
  evidence: z.enum(["stated", "structural"]),
  match: z.enum(["strong", "partial", "missing"]),
  profile_evidence: z.string().nullable(),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const ScoresSchema = z.object({
  cv_match: score,
  target_fit: score,
  level_fit: score,
  logistics: score,
  compensation: score,
  legitimacy: score,
});
export type Scores = z.infer<typeof ScoresSchema>;

export const CAP_RULES = ["critical_missing", "level_gap", "no_work_authorization", "deal_breaker"] as const;
export type CapRule = (typeof CAP_RULES)[number];

/** What the model returns. total, decision and caps are re-checked in code (see score.ts). */
export const EvaluationSchema = z.object({
  company: z.string(),
  role: z.string(),
  location: z.string(),
  work_model: z.enum(["onsite", "hybrid", "remote", "unknown"]),
  url: z.string().nullable(),
  seniority: z.string(),
  years_required: z.string().nullable(),
  stated_salary: z.string().nullable(),
  requirements: z.array(RequirementSchema),
  scores: ScoresSchema,
  work_authorization_blocked: z
    .boolean()
    .describe("true only if the user cannot already work there AND the JD says it will not sponsor a visa"),
  deal_breakers_hit: z.array(z.string()).describe("Deal-breakers from the targets that this posting triggers"),
  caps_applied: z.array(z.object({ rule: z.enum(CAP_RULES), reason: z.string() })),
  total: z.number(),
  decision: z.enum(DECISIONS),
  verdict: z.string(),
  strengths: z.array(z.string()),
  gaps: z.array(z.object({ gap: z.string(), severity: z.enum(["high", "medium", "low"]), mitigation: z.string() })),
  tailoring: z.object({
    lead_with: z.array(z.string()),
    keywords_present: z.array(z.string()),
    keywords_missing: z.array(z.string()),
  }),
  ask_before_commit: z.array(z.string()),
  legitimacy: z.object({
    tier: z.enum(["High confidence", "Proceed with caution", "Suspicious"]),
    signals: z.array(z.object({ signal: z.string(), finding: z.string(), weight: z.enum(["positive", "neutral", "negative"]) })),
  }),
  injection_flags: z.array(z.string()),
});
export type Evaluation = z.infer<typeof EvaluationSchema>;
export type FinalEvaluation = Evaluation & { model_total: number; overridden: boolean };
