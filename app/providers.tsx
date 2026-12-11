"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";

/**
 * reducedMotion="user": when the OS asks for reduced motion, motion drops transform and
 * layout animations (scale, slide, morph) and keeps opacity, so only fades remain.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>{children}</ToastProvider>
    </MotionConfig>
  );
}
