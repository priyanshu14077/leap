import type { Evaluation } from "./schema";

/** A complete, valid evaluation used by tests. */
export function makeEvaluation(over: Partial<Evaluation> = {}): Evaluation {
  return {
    company: "Fernbank Labs",
    role: "Backend Engineer",
    location: "Remote",
    work_model: "remote",
    url: null,
    seniority: "mid",
    years_required: "3+",
    stated_salary: null,
    requirements: [
      { text: "TypeScript", importance: "critical", evidence: "stated", match: "strong", profile_evidence: "Built APIs in TypeScript" },
    ],
    scores: { cv_match: 5, target_fit: 5, level_fit: 5, logistics: 5, compensation: 5, legitimacy: 5 },
    work_authorization_blocked: false,
    deal_breakers_hit: [],
    caps_applied: [],
    total: 5,
    decision: "Strong apply",
    verdict: "Every critical requirement has direct evidence.",
    strengths: ["a", "b", "c"],
    gaps: [],
    tailoring: { lead_with: [], keywords_present: [], keywords_missing: [] },
    ask_before_commit: [],
    legitimacy: { tier: "High confidence", signals: [] },
    injection_flags: [],
    ...over,
  };
}
