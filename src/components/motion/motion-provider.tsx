"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";

const loadDomAnimation = () => import("./dom-animation").then((mod) => mod.default);

/** Provides global reduced-motion compliance and async tree-shaken Motion features across the site. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadDomAnimation} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
