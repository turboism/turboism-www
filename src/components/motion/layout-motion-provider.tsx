"use client";

import { useCallback, useState, type ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import { MotionFeaturesReadyContext, UNAVAILABLE_FEATURES } from "./features-ready";

/**
 * Provides standalone reduced-motion compliance and async layout-projection Motion features (`domMax`)
 * scoped to routes that require shared `layoutId` indicators or `AnimatePresence mode="popLayout"`.
 */
export function LayoutMotionProvider({ children }: { children: ReactNode }) {
  const [featuresReady, setFeaturesReady] = useState(false);
  const loadFeatures = useCallback(
    () =>
      import("./dom-max")
        .then((mod) => mod.default)
        .then((features) => {
          setFeaturesReady(true);
          return features;
        })
        .catch(() => UNAVAILABLE_FEATURES),
    [],
  );

  return (
    <MotionConfig reducedMotion="user">
      <MotionFeaturesReadyContext.Provider value={featuresReady}>
        <LazyMotion features={loadFeatures} strict>
          {children}
        </LazyMotion>
      </MotionFeaturesReadyContext.Provider>
    </MotionConfig>
  );
}
