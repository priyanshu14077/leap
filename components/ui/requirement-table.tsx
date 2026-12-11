import { cn } from "@/lib/cn";

export type Requirement = {
  text: string;
  importance: "critical" | "high" | "preferred";
  evidence: "stated" | "structural";
  match: "strong" | "partial" | "missing";
  profile_evidence: string | null;
};

const matchStyle = {
  strong: { icon: "✓", label: "Strong", cls: "text-accent-strong" },
  partial: { icon: "◐", label: "Partial", cls: "text-ochre-ink" },
  missing: { icon: "✕", label: "Missing", cls: "text-terracotta-ink" },
} as const;

export function RequirementTable({ requirements }: { requirements: Requirement[] }) {
  return (
    <div className="overflow-x-auto rounded-card border border-hairline">
      <table className="w-full border-collapse text-left text-ui">
        <thead className="bg-surface">
          <tr className="border-b border-hairline-strong">
            {["Requirement", "Importance", "Match", "Evidence from your profile"].map((h) => (
              <th key={h} scope="col" className="meta-caps h-10 px-3 font-medium text-ink-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-surface-raised">
          {requirements.map((r, i) => {
            const m = matchStyle[r.match];
            return (
              <tr key={i} className="border-b border-hairline last:border-0">
                <td className="px-3 py-2.5 text-ink">{r.text}</td>
                <td className="px-3 py-2.5 text-meta whitespace-nowrap text-ink-muted">
                  {r.importance}
                  {r.evidence === "structural" && " · implied"}
                </td>
                <td className={cn("px-3 py-2.5 font-medium whitespace-nowrap", m.cls)}>
                  <span aria-hidden>{m.icon}</span> {m.label}
                </td>
                <td className="max-w-[18rem] px-3 py-2.5">
                  {r.profile_evidence ? (
                    <span className="block truncate text-ink-muted italic" title={r.profile_evidence}>
                      “{r.profile_evidence}”
                    </span>
                  ) : (
                    <span className="text-meta text-ink-muted">No evidence in profile</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
