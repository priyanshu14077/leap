import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { connection } from "next/server";
import { Providers } from "./providers";
import "./globals.css";

const serif = Instrument_Serif({ weight: "400", subsets: ["latin"], variable: "--font-instrument-serif" });
const sans = Plus_Jakarta_Sans({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-plus-jakarta" });
const mono = JetBrains_Mono({ weight: "500", subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: { default: "Leap", template: "%s · Leap" },
  description: "Upload a resume, evaluate job postings against it, and get an honest verdict for each one.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every request renders dynamically so Next.js can apply the per-request CSP nonce (proxy.ts).
  await connection();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-canvas text-ink">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
