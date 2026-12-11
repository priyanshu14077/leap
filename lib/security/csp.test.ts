import { describe, expect, it } from "vitest";
import { buildCsp, createNonce } from "./csp";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((d) => d === name || d.startsWith(`${name} `));

describe("buildCsp", () => {
  const csp = buildCsp("abc123", false);

  it("puts the nonce on scripts and styles, with strict-dynamic", () => {
    expect(directive(csp, "script-src")).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(directive(csp, "style-src")).toBe("style-src 'self' 'nonce-abc123'");
  });

  it("only lets forms post to our own origin", () => {
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
  });

  it("forbids framing and plugins", () => {
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
  });

  it("never allows unsafe-inline scripts or unsafe-eval in production", () => {
    expect(directive(csp, "script-src")).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
    expect(directive(csp, "upgrade-insecure-requests")).toBeDefined();
  });

  it("allows unsafe-eval only in development (React dev tooling)", () => {
    expect(directive(buildCsp("n", true), "script-src")).toContain("'unsafe-eval'");
  });

  it("allows images only from our own origin (remote photos go through the image optimizer)", () => {
    expect(directive(csp, "img-src")).toBe("img-src 'self' blob: data:");
  });

  it("limits browser connections to our own origin", () => {
    expect(directive(csp, "connect-src")).toBe("connect-src 'self'");
  });
});

describe("createNonce", () => {
  it("returns a fresh base64 value of 128 bits each call", () => {
    const a = createNonce();
    const b = createNonce();
    expect(a).not.toBe(b);
    expect(atob(a)).toHaveLength(16);
  });
});
