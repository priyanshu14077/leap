import type { Transition } from "motion/react";

/** Default spring for every movement: about 150 ms to settle. */
export const spring: Transition = { type: "spring", stiffness: 520, damping: 42 };
/** Default fade. */
export const fade: Transition = { duration: 0.12, ease: "easeOut" };
