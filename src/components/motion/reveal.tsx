"use client";

import type { ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useMotionFeaturesReady } from "./features-ready";
import {
  CHANNEL_SHIFT_PX,
  DURATION_BASE_SEC,
  DURATION_FAST_SEC,
  REVEAL_OFFSET_PX,
  VIEWPORT_ONCE,
  VIOLET_EASE,
  computeStaggerDelay,
} from "./tokens";

interface RevealProps {
  children: ReactNode;
  index?: number;
  delaySec?: number;
  className?: string;
  immediate?: boolean;
}

/** Fades and translates content upward once when entering the viewport. */
export function Reveal({
  children,
  index = 0,
  delaySec,
  className,
  immediate = false,
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const featuresReady = useMotionFeaturesReady();
  const resolvedDelay = delaySec ?? computeStaggerDelay(index);

  if (immediate) {
    return <div className={className}>{children}</div>;
  }

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      className={className}
      initial={featuresReady ? { opacity: 0, y: REVEAL_OFFSET_PX } : false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: DURATION_BASE_SEC,
        delay: resolvedDelay,
        ease: VIOLET_EASE,
      }}
    >
      {children}
    </m.div>
  );
}

interface ChannelTransitionProps {
  transitionKey: string;
  direction: "forward" | "backward" | null;
  children: ReactNode;
  className?: string;
}

/** Transitions release panels directionally when switching between release channels. */
export function ChannelTransition({
  transitionKey,
  direction,
  children,
  className,
}: ChannelTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const featuresReady = useMotionFeaturesReady();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const offset =
    direction === "forward" ? CHANNEL_SHIFT_PX : direction === "backward" ? -CHANNEL_SHIFT_PX : 0;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={transitionKey}
        className={className}
        initial={featuresReady ? { opacity: 0, x: offset } : false}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -offset * 0.5 }}
        transition={{
          duration: DURATION_FAST_SEC,
          ease: VIOLET_EASE,
        }}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}
