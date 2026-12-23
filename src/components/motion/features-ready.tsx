"use client";

import { createContext, useContext } from "react";
import type { FeatureBundle } from "motion/react";

/** Fallback bundle so `LazyMotion` never receives a rejected feature promise. */
export const UNAVAILABLE_FEATURES = {} as FeatureBundle;

export const MotionFeaturesReadyContext = createContext(false);

/** Reports whether the nearest `LazyMotion` provider resolved its feature bundle. */
export function useMotionFeaturesReady() {
  return useContext(MotionFeaturesReadyContext);
}
