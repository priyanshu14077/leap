import type { Metadata } from "next";
import { Gallery } from "./gallery";

export const metadata: Metadata = { title: "Design system" };

/** Public: shows every token and component in every state with fictional sample data. */
export default function DesignPage() {
  return <Gallery />;
}
