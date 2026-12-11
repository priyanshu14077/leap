export const DECISIONS = ["Strong apply", "Apply", "Consider", "Skip"] as const;
export type Decision = (typeof DECISIONS)[number];

export const ROW_STATUSES = ["queued", "evaluating", "done", "needs_input", "failed"] as const;
export type RowStatus = (typeof ROW_STATUSES)[number];

/** CSS variable for the fill colour of gauges and bars for each decision. */
export const decisionFill: Record<Decision, string> = {
  "Strong apply": "var(--accent)",
  Apply: "var(--accent)",
  Consider: "var(--ochre)",
  Skip: "var(--terracotta)",
};
