import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast, mix } from "./contrast";

// Read the real token values from globals.css so this test fails if a token drifts.
const css = readFileSync(join(__dirname, "../../app/globals.css"), "utf8");
const root = css.slice(css.indexOf(":root {"), css.indexOf("@theme"));
function token(name: string): string {
  const m = root.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!m) throw new Error(`token --${name} not found as a hex value`);
  return m[1].toLowerCase();
}

const raised = token("surface-raised");
const tint = (name: string, pct: number) => mix(token(name), raised, pct);

// [foreground, background, minimum ratio]. 4.5 = AA body text; 3 = AA non-text UI (bars, dots, borders).
const pairs: Array<[string, string, string, string, number]> = [
  ["ink", token("ink"), "canvas", token("canvas"), 4.5],
  ["ink", token("ink"), "surface", token("surface"), 4.5],
  ["ink-muted", token("ink-muted"), "canvas", token("canvas"), 4.5],
  ["ink-muted", token("ink-muted"), "surface", token("surface"), 4.5],
  ["ink-muted", token("ink-muted"), "surface-raised", raised, 4.5],
  ["on-accent", token("on-accent"), "accent-strong (primary button)", token("accent-strong"), 4.5],
  ["on-accent", token("on-accent"), "accent-deep (primary hover)", token("accent-deep"), 4.5],
  ["on-accent", token("on-accent"), "terracotta (destructive button)", token("terracotta"), 4.5],
  ["on-accent", token("on-accent"), "terracotta-ink (destructive hover)", token("terracotta-ink"), 4.5],
  ["accent-strong (links)", token("accent-strong"), "surface", token("surface"), 4.5],
  ["accent-strong", token("accent-strong"), "accent-tint (Apply pill)", tint("accent", 0.14), 4.5],
  ["ochre-ink", token("ochre-ink"), "surface", token("surface"), 4.5],
  ["ochre-ink", token("ochre-ink"), "ochre-tint (Consider pill)", tint("ochre", 0.16), 4.5],
  ["terracotta-ink", token("terracotta-ink"), "surface", token("surface"), 4.5],
  ["terracotta-ink", token("terracotta-ink"), "terracotta-tint (Skip pill)", tint("terracotta", 0.14), 4.5],
  ["ink", token("ink"), "accent-tint", tint("accent", 0.14), 4.5],
  ["accent (gauge, bar)", token("accent"), "surface", token("surface"), 3],
  ["accent (gauge, bar)", token("accent"), "surface-raised", raised, 3],
  ["ochre (gauge, bar)", token("ochre"), "surface-raised", raised, 3],
  ["terracotta (gauge, bar)", token("terracotta"), "surface-raised", raised, 3],
];

describe("design tokens meet WCAG AA", () => {
  it.each(pairs)("%s on %s", (_f, fg, _b, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });

  it("documents why the primary button does not use --accent as its fill", () => {
    expect(contrast(token("on-accent"), token("accent"))).toBeLessThan(4.5);
  });
});

describe("console palette meets WCAG AA", () => {
  const block = css.slice(css.indexOf("html:has([data-console]) {"));
  const c = (name: string) => {
    const m = block.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
    return (m ? m[1] : token(name)).toLowerCase();
  };
  const raisedC = c("surface-raised");
  const tintC = (name: string, pct: number) => mix(token(name), raisedC, pct);
  const consolePairs: Array<[string, string, string, string, number]> = [
    ["ink", c("ink"), "surface", c("surface"), 4.5],
    ["ink-muted", c("ink-muted"), "surface", c("surface"), 4.5],
    ["ink-muted", c("ink-muted"), "surface-raised", raisedC, 4.5],
    ["accent-strong", c("accent-strong"), "surface", c("surface"), 4.5],
    ["ochre-ink", c("ochre-ink"), "surface-raised", raisedC, 4.5],
    ["terracotta-ink", c("terracotta-ink"), "surface-raised", raisedC, 4.5],
    ["accent-strong", c("accent-strong"), "accent-tint", tintC("accent", 0.14), 4.5],
    ["ochre-ink", c("ochre-ink"), "ochre-tint", tintC("ochre", 0.16), 4.5],
    ["terracotta-ink", c("terracotta-ink"), "terracotta-tint", tintC("terracotta", 0.14), 4.5],
    ["accent (bar)", c("accent"), "surface-raised", raisedC, 3],
  ];
  it.each(consolePairs)("%s on %s", (_f, fg, _b, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});
