import type { NextConfig } from "next";

// cacheComponents is off: every page is per-user and the nonce-based CSP in proxy.ts
// requires dynamic rendering. ATS responses are cached with fetch's `next.revalidate` instead.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // PGlite ships WASM + data files that must stay out of the bundle; the rubric is read at runtime.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: { "/**": ["./lib/eval/rubric.md", "./drizzle/**"] },
  images: {
    // Landing-page photography. Proxied by the image optimizer, so the browser never contacts this host.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", port: "", pathname: "/photo-*", search: "?auto=format&fit=crop&q=80&w=2400" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
