"use client";

import type { ReactNode } from "react";
import { m, useReducedMotion } from "motion/react";
import { useMotionFeaturesReady } from "./features-ready";
import { DURATION_REVEAL_SEC, REVEAL_OFFSET_PX, STAGGER_STEP_SEC, VIOLET_EASE } from "./tokens";

interface TextRevealProps {
  segments: readonly ReactNode[];
  baseDelaySec?: number;
  staggerSec?: number;
  className?: string;
}

/** Animates display headline segments with a letterpress upward settle on initial paint. */
export function TextReveal({
  segments,
  baseDelaySec = 0,
  staggerSec = STAGGER_STEP_SEC * 1.5,
  className,
}: TextRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const featuresReady = useMotionFeaturesReady();

  if (prefersReducedMotion) {
    return (
      <span className={className}>
        {segments.map((segment, index) => (
          <span key={index}>{segment}</span>
        ))}
      </span>
    );
  }

  return (
    <span className={className}>
      {segments.map((segment, index) => (
        <m.span
          key={featuresReady ? index : `pending-${index}`}
          style={{ display: "inline-block" }}
          initial={featuresReady ? { y: REVEAL_OFFSET_PX } : false}
          animate={{ y: 0 }}
          transition={{
            duration: DURATION_REVEAL_SEC,
            delay: baseDelaySec + index * staggerSec,
            ease: VIOLET_EASE,
          }}
        >
          {segment}
        </m.span>
      ))}
    </span>
  );
}
