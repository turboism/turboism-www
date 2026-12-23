"use client";

import type { ReactNode } from "react";
import { LazyMotion } from "motion/react";

const loadDomMax = () => import("./dom-max").then((mod) => mod.default);

/**
 * Provides async layout-projection Motion features (`domMax`) scoped to routes
 * that require shared `layoutId` indicators or `AnimatePresence mode="popLayout"`.
 */
export function LayoutMotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadDomMax} strict>
      {children}
    </LazyMotion>
  );
}
