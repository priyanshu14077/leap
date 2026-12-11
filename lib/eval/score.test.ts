import { describe, expect, it } from "vitest";
import { makeEvaluation } from "./fixture";
import { decide, finalize, weightedTotal } from "./score";

const scores = { cv_match: 4.0, target_fit: 4.5, level_fit: 4.0, logistics: 3.0, compensation: 3.0, legitimacy: 4.0 };

describe("weightedTotal", () => {
  it("applies the six weights and rounds to one decimal", () => {
    // 1.4 + 0.9 + 0.6 + 0.3 + 0.3 + 0.4 = 3.9
    expect(weightedTotal(scores)).toBe(3.9);
  });
});

describe("decide", () => {
  it.each([
    [5, "Strong apply"],
    [4.5, "Strong apply"],
    [4.4, "Apply"],
    [4.0, "Apply"],
    [3.9, "Consider"],
    [3.0, "Consider"],
    [2.9, "Skip"],
  ] as const)("%s → %s", (total, d) => expect(decide(total)).toBe(d));
});

describe("finalize", () => {
  it("overrides the model's total and decision when they disagree", () => {
    const f = finalize(makeEvaluation({ scores, total: 4.8, decision: "Strong apply" }));
    expect(f.total).toBe(3.9);
    expect(f.decision).toBe("Consider");
    expect(f.overridden).toBe(true);
    expect(f.model_total).toBe(4.8);
  });

  it("keeps agreeing numbers and reports no override", () => {
    const f = finalize(makeEvaluation());
    expect(f.total).toBe(5);
    expect(f.overridden).toBe(false);
  });

  it("clamps out-of-range scores to 1.0–5.0", () => {
    const f = finalize(makeEvaluation({ scores: { ...scores, cv_match: 9, legitimacy: -2 } }));
    expect(f.scores.cv_match).toBe(5);
    expect(f.scores.legitimacy).toBe(1);
  });

  it("caps at 3.4 when a stated critical requirement is missing, even if the model forgot the cap", () => {
    const f = finalize(
      makeEvaluation({
        requirements: [{ text: "Kubernetes", importance: "critical", evidence: "stated", match: "missing", profile_evidence: null }],
        caps_applied: [],
      }),
    );
    expect(f.total).toBe(3.4);
    expect(f.decision).toBe("Consider");
    expect(f.caps_applied.map((c) => c.rule)).toEqual(["critical_missing"]);
  });

  it("does not cap a structural critical requirement", () => {
    const f = finalize(
      makeEvaluation({ requirements: [{ text: "Go", importance: "critical", evidence: "structural", match: "missing", profile_evidence: null }] }),
    );
    expect(f.total).toBe(5);
  });

  it("drops a cap the model claimed but the data does not support", () => {
    const f = finalize(makeEvaluation({ caps_applied: [{ rule: "deal_breaker", reason: "made up" }] }));
    expect(f.caps_applied).toEqual([]);
    expect(f.total).toBe(5);
  });

  it("applies the lowest of several caps", () => {
    const f = finalize(
      makeEvaluation({
        scores: { ...scores, level_fit: 1.5, cv_match: 5, target_fit: 5 },
        work_authorization_blocked: true,
        deal_breakers_hit: ["On-call every week"],
      }),
    );
    expect(f.total).toBe(2.0);
    expect(f.decision).toBe("Skip");
    expect(f.caps_applied.map((c) => c.rule)).toEqual(["level_gap", "no_work_authorization", "deal_breaker"]);
  });

  it("keeps the model's reason text for a cap it named correctly", () => {
    const f = finalize(makeEvaluation({ deal_breakers_hit: ["Relocation to Mars"], caps_applied: [{ rule: "deal_breaker", reason: "Requires relocation" }] }));
    expect(f.caps_applied[0].reason).toBe("Requires relocation");
  });
});
