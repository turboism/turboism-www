/** Shared editorial motion physics and timing tokens aligned with Violet V4. */
export const VIOLET_EASE = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.85,
} as const;

export const SPRING_GENTLE = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 0.9,
} as const;

export const DURATION_FAST_SEC = 0.2;
export const DURATION_BASE_SEC = 0.36;
export const DURATION_REVEAL_SEC = 0.48;
export const DURATION_DIGIT_SEC = 0.38;

export const STAGGER_STEP_SEC = 0.04;
export const STAGGER_MAX_DELAY_SEC = 0.36;

export const REVEAL_OFFSET_PX = 14;
export const CHANNEL_SHIFT_PX = 20;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
} as const;

/** Caps grid stagger delay so lower items never wait excessively on long lists. */
export function computeStaggerDelay(index: number, stepSec = STAGGER_STEP_SEC): number {
  return Math.min(index * stepSec, STAGGER_MAX_DELAY_SEC);
}
