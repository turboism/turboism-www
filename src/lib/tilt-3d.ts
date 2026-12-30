import type { PointerEvent } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const POINTER_CENTER_RATIO = 0.5;
const POINTER_DOUBLE_SCALE = 2;
const PERCENT_SCALE = 100;
const RESET_TILT_DEG = 0;
const DEFAULT_POINTER_PERCENT = 50;
const DEFAULT_OFFSET_PERCENT = 0;

export const DEFAULT_MAX_TILT_DEG = 8;
export const ACTION_BUTTON_MAX_TILT_DEG = 9;

export interface TiltPointerSample {
  readonly ratioX: number;
  readonly ratioY: number;
  readonly rect: DOMRect;
}

interface TiltElementState {
  rect: DOMRect | null;
  generation: number;
  rafId: number | null;
  pendingRx: string;
  pendingRy: string;
  pendingMx: string;
  pendingMy: string;
  pendingTx: string;
  pendingTy: string;
}

let reducedMotionMediaQuery: MediaQueryList | null = null;
let reducedMotionMatchMediaFn: typeof window.matchMedia | null = null;
let reducedMotionMatches = false;
let reducedMotionListener: ((event: MediaQueryListEvent) => void) | null = null;

let tiltStates = new WeakMap<HTMLElement, TiltElementState>();
let layoutGeneration = 0;
let layoutInvalidationWindow: Window | null = null;
let layoutInvalidationListener: (() => void) | null = null;

function detachLayoutInvalidationListeners(): void {
  if (!layoutInvalidationWindow || !layoutInvalidationListener) {
    return;
  }
  if (typeof layoutInvalidationWindow.removeEventListener === "function") {
    layoutInvalidationWindow.removeEventListener("resize", layoutInvalidationListener);
    layoutInvalidationWindow.removeEventListener("scroll", layoutInvalidationListener, {
      capture: true,
    });
  }
  layoutInvalidationWindow = null;
  layoutInvalidationListener = null;
}

function ensureLayoutInvalidationListeners(): void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
    return;
  }
  if (layoutInvalidationWindow === window && layoutInvalidationListener) {
    return;
  }
  detachLayoutInvalidationListeners();
  const handleLayoutInvalidation = () => {
    layoutGeneration += 1;
  };
  window.addEventListener("resize", handleLayoutInvalidation, { passive: true });
  window.addEventListener("scroll", handleLayoutInvalidation, { passive: true, capture: true });
  layoutInvalidationWindow = window;
  layoutInvalidationListener = handleLayoutInvalidation;
}

function getOrCreateTiltState(element: HTMLElement): TiltElementState {
  let state = tiltStates.get(element);
  if (!state) {
    state = {
      rect: null,
      generation: -1,
      rafId: null,
      pendingRx: "",
      pendingRy: "",
      pendingMx: "",
      pendingMy: "",
      pendingTx: "",
      pendingTy: "",
    };
    tiltStates.set(element, state);
  }
  return state;
}

function cancelPendingTiltFrame(state: TiltElementState): void {
  if (state.rafId === null) {
    return;
  }
  if (typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
    window.cancelAnimationFrame(state.rafId);
  }
  state.rafId = null;
}

function writeTiltProperties(
  element: HTMLElement,
  rx: string,
  ry: string,
  mx: string,
  my: string,
  tx: string,
  ty: string,
): void {
  element.style.setProperty("--rx", rx);
  element.style.setProperty("--ry", ry);
  element.style.setProperty("--mx", mx);
  element.style.setProperty("--my", my);
  element.style.setProperty("--tx", tx);
  element.style.setProperty("--ty", ty);
}

/**
 * Resets the module-level DOMRect cache and detaches layout invalidation listeners.
 * Primarily intended for deterministic unit tests.
 */
export function resetTiltCache(): void {
  detachLayoutInvalidationListeners();
  layoutGeneration = 0;
  tiltStates = new WeakMap<HTMLElement, TiltElementState>();
}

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
 * Pre-warms the cached DOMRect for an interactive element on pointerenter and
 * ensures global passive resize/scroll invalidation listeners are registered.
 */
export function primeTiltRect(element: HTMLElement): DOMRect | null {
  if (prefersReducedMotion()) {
    return null;
  }
  ensureLayoutInvalidationListeners();
  const rect = element.getBoundingClientRect();
  const state = getOrCreateTiltState(element);
  if (rect.width === 0 || rect.height === 0) {
    state.rect = null;
    state.generation = -1;
    return null;
  }
  state.rect = rect;
  state.generation = layoutGeneration;
  return rect;
}

/**
 * Updates CSS custom properties (--rx, --ry, --mx, --my, --tx, --ty) on an element to
 * drive pointer-tracked 3D tilt and composited specular highlight transforms, returning the
 * sampled pointer ratios and bounding rect so callers can reuse layout reads.
 * Reuses cached DOMRect geometry and coalesces style writes into one rAF per element.
 */
export function applyTiltVariables(
  element: HTMLElement,
  event: PointerEvent<HTMLElement>,
  maxTiltDeg: number = DEFAULT_MAX_TILT_DEG,
): TiltPointerSample | null {
  if (prefersReducedMotion()) {
    const existingState = tiltStates.get(element);
    if (existingState) {
      cancelPendingTiltFrame(existingState);
    }
    return null;
  }
  ensureLayoutInvalidationListeners();
  const state = getOrCreateTiltState(element);
  let rect = state.generation === layoutGeneration ? state.rect : null;
  if (!rect) {
    const measured = element.getBoundingClientRect();
    if (measured.width === 0 || measured.height === 0) {
      state.rect = null;
      state.generation = -1;
      return null;
    }
    rect = measured;
    state.rect = rect;
    state.generation = layoutGeneration;
  }
  const ratioX = (event.clientX - rect.left) / rect.width;
  const ratioY = (event.clientY - rect.top) / rect.height;
  const rotateY = (ratioX - POINTER_CENTER_RATIO) * POINTER_DOUBLE_SCALE * maxTiltDeg;
  const rotateX = (POINTER_CENTER_RATIO - ratioY) * POINTER_DOUBLE_SCALE * maxTiltDeg;
  const rx = `${rotateX.toFixed(2)}deg`;
  const ry = `${rotateY.toFixed(2)}deg`;
  const mx = `${(ratioX * PERCENT_SCALE).toFixed(1)}%`;
  const my = `${(ratioY * PERCENT_SCALE).toFixed(1)}%`;
  const tx = `${((ratioX - POINTER_CENTER_RATIO) * PERCENT_SCALE).toFixed(1)}%`;
  const ty = `${((ratioY - POINTER_CENTER_RATIO) * PERCENT_SCALE).toFixed(1)}%`;

  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    state.pendingRx = rx;
    state.pendingRy = ry;
    state.pendingMx = mx;
    state.pendingMy = my;
    state.pendingTx = tx;
    state.pendingTy = ty;
    if (state.rafId === null) {
      state.rafId = window.requestAnimationFrame(() => {
        state.rafId = null;
        if (tiltStates.get(element) !== state || prefersReducedMotion()) {
          return;
        }
        writeTiltProperties(
          element,
          state.pendingRx,
          state.pendingRy,
          state.pendingMx,
          state.pendingMy,
          state.pendingTx,
          state.pendingTy,
        );
      });
    }
  } else {
    writeTiltProperties(element, rx, ry, mx, my, tx, ty);
  }
  return { ratioX, ratioY, rect };
}

/**
 * Cancels any queued tilt frame, clears the cached DOMRect, and resets
 * pointer-tracked 3D tilt CSS custom properties back to neutral.
 */
export function resetTiltVariables(element: HTMLElement): void {
  const state = tiltStates.get(element);
  if (state) {
    cancelPendingTiltFrame(state);
    state.rect = null;
    state.generation = -1;
  }
  writeTiltProperties(
    element,
    `${RESET_TILT_DEG}deg`,
    `${RESET_TILT_DEG}deg`,
    `${DEFAULT_POINTER_PERCENT}%`,
    `${DEFAULT_POINTER_PERCENT}%`,
    `${DEFAULT_OFFSET_PERCENT}%`,
    `${DEFAULT_OFFSET_PERCENT}%`,
  );
}
