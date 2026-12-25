"use client";

import { useCallback, useState, type ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import { MotionFeaturesReadyContext, UNAVAILABLE_FEATURES } from "./features-ready";

/** Provides route-scoped reduced-motion compliance and code-split `domAnimation` Motion features. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [featuresReady, setFeaturesReady] = useState(false);
  const loadFeatures = useCallback(
    () =>
      import("./dom-animation")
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
