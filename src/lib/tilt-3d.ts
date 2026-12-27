import type { PointerEvent } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const POINTER_CENTER_RATIO = 0.5;
const POINTER_DOUBLE_SCALE = 2;
const PERCENT_SCALE = 100;
const RESET_TILT_DEG = 0;
const DEFAULT_POINTER_PERCENT = 50;

export const DEFAULT_MAX_TILT_DEG = 8;
export const ACTION_BUTTON_MAX_TILT_DEG = 9;

export interface TiltPointerSample {
  readonly ratioX: number;
  readonly ratioY: number;
  readonly rect: DOMRect;
}

let reducedMotionMediaQuery: MediaQueryList | null = null;
let reducedMotionMatchMediaFn: typeof window.matchMedia | null = null;
let reducedMotionMatches = false;
let reducedMotionListener: ((event: MediaQueryListEvent) => void) | null = null;

function detachReducedMotionListener(): void {
  if (!reducedMotionMediaQuery || !reducedMotionListener) {
    return;
  }
  if (typeof reducedMotionMediaQuery.removeEventListener === "function") {
    reducedMotionMediaQuery.removeEventListener("change", reducedMotionListener);
  } else if (typeof reducedMotionMediaQuery.removeListener === "function") {
    reducedMotionMediaQuery.removeListener(reducedMotionListener);
  }
  reducedMotionMediaQuery = null;
  reducedMotionMatchMediaFn = null;
  reducedMotionListener = null;
}

/**
 * Resets the module-level prefers-reduced-motion cache and detaches its listener.
 * Primarily intended for deterministic unit tests.
 */
export function resetReducedMotionCache(): void {
  detachReducedMotionListener();
  reducedMotionMatches = false;
}

/**
 * Returns whether the user prefers reduced motion using a cached MediaQueryList
 * subscription so hot pointer/animation paths do not call window.matchMedia repeatedly.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  if (reducedMotionMediaQuery && reducedMotionMatchMediaFn === window.matchMedia) {
    return reducedMotionMatches;
  }
  detachReducedMotionListener();
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  reducedMotionMatchMediaFn = window.matchMedia;
  reducedMotionMediaQuery = mql;
  reducedMotionMatches = Boolean(mql?.matches);
  const handleChange = (event: MediaQueryListEvent) => {
    reducedMotionMatches =
      typeof event?.matches === "boolean" ? event.matches : Boolean(mql?.matches);
  };
  reducedMotionListener = handleChange;
  if (mql && typeof mql.addEventListener === "function") {
    mql.addEventListener("change", handleChange);
  } else if (mql && typeof mql.addListener === "function") {
    mql.addListener(handleChange);
  }
  return reducedMotionMatches;
}

/**
 * Updates CSS custom properties (--rx, --ry, --mx, --my) on an element to
 * drive pointer-tracked 3D tilt and specular highlight effects, returning the
 * sampled pointer ratios and bounding rect so callers can reuse layout reads.
 */
export function applyTiltVariables(
  element: HTMLElement,
  event: PointerEvent<HTMLElement>,
  maxTiltDeg: number = DEFAULT_MAX_TILT_DEG,
): TiltPointerSample | null {
  if (prefersReducedMotion()) {
    return null;
  }
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return null;
  }
  const ratioX = (event.clientX - rect.left) / rect.width;
  const ratioY = (event.clientY - rect.top) / rect.height;
  const rotateY = (ratioX - POINTER_CENTER_RATIO) * POINTER_DOUBLE_SCALE * maxTiltDeg;
  const rotateX = (POINTER_CENTER_RATIO - ratioY) * POINTER_DOUBLE_SCALE * maxTiltDeg;
  element.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
  element.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
  element.style.setProperty("--mx", `${(ratioX * PERCENT_SCALE).toFixed(1)}%`);
  element.style.setProperty("--my", `${(ratioY * PERCENT_SCALE).toFixed(1)}%`);
  return { ratioX, ratioY, rect };
}

/**
 * Resets pointer-tracked 3D tilt CSS custom properties back to neutral.
 */
export function resetTiltVariables(element: HTMLElement): void {
  element.style.setProperty("--rx", `${RESET_TILT_DEG}deg`);
  element.style.setProperty("--ry", `${RESET_TILT_DEG}deg`);
  element.style.setProperty("--mx", `${DEFAULT_POINTER_PERCENT}%`);
  element.style.setProperty("--my", `${DEFAULT_POINTER_PERCENT}%`);
}
