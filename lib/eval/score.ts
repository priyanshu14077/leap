import type { Decision } from "./decision";
import type { CapRule, Evaluation, FinalEvaluation, Scores } from "./schema";

export const WEIGHTS: Record<keyof Scores, number> = {
  cv_match: 0.35,
  target_fit: 0.2,
  level_fit: 0.15,
  logistics: 0.1,
  compensation: 0.1,
  legitimacy: 0.1,
};

export const CAP_LIMITS: Record<CapRule, number> = {
  critical_missing: 3.4,
  level_gap: 2.9,
  no_work_authorization: 2.5,
  deal_breaker: 2.0,
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number) => Math.min(5, Math.max(1, round1(n)));

export function clampScores(s: Scores): Scores {
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, clamp(v)])) as Scores;
}

export function weightedTotal(s: Scores): number {
  const sum = (Object.keys(WEIGHTS) as (keyof Scores)[]).reduce((acc, k) => acc + s[k] * WEIGHTS[k], 0);
  return round1(sum);
}

export function decide(total: number): Decision {
  if (total >= 4.5) return "Strong apply";
  if (total >= 4.0) return "Apply";
  if (total >= 3.0) return "Consider";
  return "Skip";
}

type CapInput = Pick<Evaluation, "requirements" | "work_authorization_blocked" | "deal_breakers_hit">;

/** Which caps fire, derived from the structured fields rather than the model's own caps list. */
export function firedCaps(e: CapInput, scores: Scores): { rule: CapRule; reason: string }[] {
  const caps: { rule: CapRule; reason: string }[] = [];
  const missing = e.requirements.filter((r) => r.importance === "critical" && r.evidence === "stated" && r.match === "missing");
  if (missing.length > 0) caps.push({ rule: "critical_missing", reason: `Missing a stated critical requirement: ${missing[0].text}` });
  if (scores.level_fit <= 1.5) caps.push({ rule: "level_gap", reason: "The seniority asked for is two or more levels away." });
  if (e.work_authorization_blocked) {
    caps.push({ rule: "no_work_authorization", reason: "You can't already work there and the posting won't sponsor a visa." });
  }
  if (e.deal_breakers_hit.length > 0) caps.push({ rule: "deal_breaker", reason: `Deal-breaker: ${e.deal_breakers_hit[0]}` });
  return caps;
}

/**
 * Recompute total, caps and decision in code. The model's numbers are overridden whenever they
 * disagree; the model's own reason text is kept when it named the same rule.
 */
export function finalize(e: Evaluation): FinalEvaluation {
  const scores = clampScores(e.scores);
  const caps = firedCaps(e, scores).map((c) => e.caps_applied.find((m) => m.rule === c.rule && m.reason.trim()) ?? c);
  const limit = Math.min(5, ...caps.map((c) => CAP_LIMITS[c.rule]));
  const total = Math.min(weightedTotal(scores), limit);
  const decision = decide(total);
  return { ...e, scores, caps_applied: caps, total, decision, model_total: e.total, overridden: round1(e.total) !== total || e.decision !== decision };
}
