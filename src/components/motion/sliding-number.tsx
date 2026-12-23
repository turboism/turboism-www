"use client";

import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useMotionFeaturesReady } from "./features-ready";
import { DURATION_DIGIT_SEC, VIOLET_EASE } from "./tokens";

const DIGIT_PATTERN = /^[0-9]$/;
const DIGIT_SLIDE_PERCENT = 100;

interface SlidingNumberProps {
  value: number;
  locale?: string;
  className?: string;
}

/** Animates formatted integer digits with vertical rolls while keeping tabular alignment. */
export function SlidingNumber({ value, locale = "en", className }: SlidingNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const featuresReady = useMotionFeaturesReady();
  const formatted = new Intl.NumberFormat(locale).format(value);

  if (prefersReducedMotion) {
    return (
      <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
        {formatted}
      </span>
    );
  }

  const chars = Array.from(formatted);

  return (
    <span
      className={className}
      aria-label={formatted}
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {chars.map((char, index) => {
        const positionKey = chars.length - index;
        if (!DIGIT_PATTERN.test(char)) {
          return (
            <span key={`sep-${positionKey}`} aria-hidden="true">
              {char}
            </span>
          );
        }

        return (
          <span
            key={`digit-${positionKey}`}
            aria-hidden="true"
            style={{
              position: "relative",
              display: "inline-block",
              overflow: "hidden",
              height: "1.15em",
              lineHeight: "1.15em",
              verticalAlign: "bottom",
            }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={`${positionKey}-${char}`}
                style={{ display: "inline-block" }}
                initial={featuresReady ? { y: `${DIGIT_SLIDE_PERCENT}%`, opacity: 0 } : false}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: `-${DIGIT_SLIDE_PERCENT}%`, opacity: 0 }}
                transition={{
                  duration: DURATION_DIGIT_SEC,
                  ease: VIOLET_EASE,
                }}
              >
                {char}
              </m.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
