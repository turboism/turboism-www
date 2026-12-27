import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  applyTiltVariables,
  prefersReducedMotion,
  resetReducedMotionCache,
} from "../src/lib/tilt-3d";
import {
  drawStubFrame,
  getSampleRows,
  getStubStripTextures,
  resetStubStripTexturesCache,
  type StubStripTextures,
} from "../src/components/sponsor-ticket-stub-renderer";

const sponsorPageSource = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);
const sponsorStubSource = readFileSync(
  new URL("../src/components/sponsor-ticket-stub.tsx", import.meta.url),
  "utf8",
);

interface MockMediaQueryList {
  matches: boolean;
  media: string;
  addEventListener?: (type: string, listener: (event: MediaQueryListEvent) => void) => void;
  removeEventListener?: (type: string, listener: (event: MediaQueryListEvent) => void) => void;
  addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
  removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
  dispatchChange: (nextMatches: boolean) => void;
}

function createMockMediaQueryList(initialMatches: boolean, legacyOnly = false): MockMediaQueryList {
  let listener: ((event: MediaQueryListEvent) => void) | null = null;
  const mql: MockMediaQueryList = {
    matches: initialMatches,
    media: "(prefers-reduced-motion: reduce)",
    dispatchChange(nextMatches: boolean) {
      mql.matches = nextMatches;
      listener?.({ matches: nextMatches } as MediaQueryListEvent);
    },
  };
  if (legacyOnly) {
    mql.addListener = (cb) => {
      listener = cb;
    };
    mql.removeListener = (cb) => {
      if (listener === cb) listener = null;
    };
  } else {
    mql.addEventListener = (_type, cb) => {
      listener = cb;
    };
    mql.removeEventListener = (_type, cb) => {
      if (listener === cb) listener = null;
    };
  }
  return mql;
}

function withMockWindow(mockWindow: unknown, fn: () => void): void {
  const originalWindow = (globalThis as { window?: unknown }).window;
  Object.defineProperty(globalThis, "window", {
    value: mockWindow,
    configurable: true,
    writable: true,
  });
  try {
    resetReducedMotionCache();
    fn();
  } finally {
    resetReducedMotionCache();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
  }
}

interface RecordedDrawImageCall {
  readonly source: HTMLCanvasElement;
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
  readonly dx: number;
  readonly dy: number;
  readonly dw: number;
  readonly dh: number;
  readonly alpha: number;
}

function createMockCanvasContext() {
  const drawImages: RecordedDrawImageCall[] = [];
  let createLinearGradientCalls = 0;
  let addColorStopCalls = 0;
  let fillRectCalls = 0;
  let saveCalls = 0;
  let restoreCalls = 0;
  let globalAlpha = 1;
  const alphaStack: number[] = [];

  const ctx = {
    imageSmoothingEnabled: false,
    imageSmoothingQuality: "low",
    fillStyle: "" as string | CanvasGradient,
    get globalAlpha() {
      return globalAlpha;
    },
    set globalAlpha(value: number) {
      globalAlpha = value;
    },
    setTransform() {},
    clearRect() {},
    save() {
      saveCalls += 1;
      alphaStack.push(globalAlpha);
    },
    restore() {
      restoreCalls += 1;
      globalAlpha = alphaStack.pop() ?? 1;
    },
    translate() {},
    transform() {},
    drawImage(
      source: HTMLCanvasElement,
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
    ) {
      drawImages.push({ source, sx, sy, sw, sh, dx, dy, dw, dh, alpha: globalAlpha });
    },
    createLinearGradient() {
      createLinearGradientCalls += 1;
      return {
        addColorStop() {
          addColorStopCalls += 1;
        },
      };
    },
    fillRect() {
      fillRectCalls += 1;
    },
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    stats() {
      return {
        drawImages,
        drawImageCalls: drawImages.length,
        createLinearGradientCalls,
        addColorStopCalls,
        fillRectCalls,
        saveCalls,
        restoreCalls,
        totalDrawCalls: drawImages.length + fillRectCalls,
      };
    },
  };
}

function createMockStripCanvasFactory() {
  let createdCount = 0;
  const factory = () => {
    createdCount += 1;
    const mock = createMockCanvasContext();
    return {
      width: 0,
      height: 0,
      getContext: () => mock.ctx,
    } as unknown as HTMLCanvasElement;
  };
  return { factory, getCreatedCount: () => createdCount };
}

test("prefersReducedMotion caches matchMedia queries and reacts to MediaQueryList change events", () => {
  // SSR / missing window safety
  withMockWindow(undefined, () => {
    assert.equal(prefersReducedMotion(), false);
  });

  // Missing matchMedia safety
  withMockWindow({}, () => {
    assert.equal(prefersReducedMotion(), false);
  });

  // Modern addEventListener subscription
  let matchMediaCalls = 0;
  const mql = createMockMediaQueryList(false, false);
  withMockWindow(
    {
      matchMedia: () => {
        matchMediaCalls += 1;
        return mql;
      },
    },
    () => {
      assert.equal(prefersReducedMotion(), false);
      assert.equal(prefersReducedMotion(), false);
      assert.equal(prefersReducedMotion(), false);
      assert.equal(matchMediaCalls, 1, "hot-path reads must not re-invoke window.matchMedia");

      mql.dispatchChange(true);
      assert.equal(prefersReducedMotion(), true);
      assert.equal(matchMediaCalls, 1);

      mql.dispatchChange(false);
      assert.equal(prefersReducedMotion(), false);
      assert.equal(matchMediaCalls, 1);
    },
  );

  // Legacy addListener fallback
  let legacyCalls = 0;
  const legacyMql = createMockMediaQueryList(true, true);
  withMockWindow(
    {
      matchMedia: () => {
        legacyCalls += 1;
        return legacyMql;
      },
    },
    () => {
      assert.equal(prefersReducedMotion(), true);
      legacyMql.dispatchChange(false);
      assert.equal(prefersReducedMotion(), false);
      assert.equal(legacyCalls, 1);
    },
  );
});

test("applyTiltVariables reads layout once before writing CSS variables and returns reusable pointer ratios", () => {
  let matchMediaCalls = 0;
  const mql = createMockMediaQueryList(false);

  withMockWindow(
    {
      matchMedia: () => {
        matchMediaCalls += 1;
        return mql;
      },
    },
    () => {
      const ops: string[] = [];
      const props = new Map<string, string>();
      const rect = { left: 100, top: 50, width: 200, height: 100 } as DOMRect;
      const element = {
        getBoundingClientRect() {
          ops.push("read");
          return rect;
        },
        style: {
          setProperty(name: string, value: string) {
            ops.push(`write:${name}`);
            props.set(name, value);
          },
        },
      } as unknown as HTMLElement;

      const sample1 = applyTiltVariables(
        element,
        { clientX: 250, clientY: 75 } as ReactPointerEvent<HTMLElement>,
        8,
      );
      assert.ok(sample1);
      assert.equal(sample1.ratioX, 0.75);
      assert.equal(sample1.ratioY, 0.25);
      assert.equal(sample1.rect, rect);
      assert.deepEqual(ops, ["read", "write:--rx", "write:--ry", "write:--mx", "write:--my"]);
      assert.equal(props.get("--rx"), "4.00deg");
      assert.equal(props.get("--ry"), "4.00deg");
      assert.equal(props.get("--mx"), "75.0%");
      assert.equal(props.get("--my"), "25.0%");

      // Second pointermove reuses cached matchMedia and performs only one read before writes
      ops.length = 0;
      const sample2 = applyTiltVariables(element, {
        clientX: 150,
        clientY: 100,
      } as ReactPointerEvent<HTMLElement>);
      assert.ok(sample2);
      assert.equal(sample2.ratioX, 0.25);
      assert.equal(sample2.ratioY, 0.5);
      assert.equal(matchMediaCalls, 1);
      assert.deepEqual(ops, ["read", "write:--rx", "write:--ry", "write:--mx", "write:--my"]);

      // Reduced motion short-circuits before reading layout or writing styles
      ops.length = 0;
      mql.dispatchChange(true);
      const reducedSample = applyTiltVariables(element, {
        clientX: 200,
        clientY: 100,
      } as ReactPointerEvent<HTMLElement>);
      assert.equal(reducedSample, null);
      assert.deepEqual(ops, []);
    },
  );
});

test("drawStubFrame takes single-blit static fast path when effectiveProgress <= 0.001", () => {
  const offscreen = { width: 176, height: 220 } as HTMLCanvasElement;
  for (const effectiveProgress of [0, 0.0005, 0.001]) {
    const mock = createMockCanvasContext();
    drawStubFrame({
      ctx: mock.ctx,
      canvasWidth: 320,
      canvasHeight: 364,
      offscreen,
      width: 88,
      height: 110,
      dpr: 2,
      effectiveProgress,
      pointerXNorm: 0.5,
      textures: null,
    });
    const s = mock.stats();
    assert.equal(s.drawImageCalls, 1, `progress=${effectiveProgress} must execute 1 drawImage`);
    assert.equal(s.createLinearGradientCalls, 0);
    assert.equal(s.addColorStopCalls, 0);
    assert.equal(s.fillRectCalls, 0);
    assert.equal(s.saveCalls, 0);
    assert.equal(s.restoreCalls, 0);
    assert.deepEqual(s.drawImages[0], {
      source: offscreen,
      sx: 0,
      sy: 0,
      sw: 176,
      sh: 220,
      dx: 48,
      dy: 32,
      dw: 88,
      dh: 110,
      alpha: 1,
    });
  }
});

test("drawStubFrame hover animation performs zero gradient allocations, merges flat bottom, and cuts draw calls by >60%", () => {
  resetStubStripTexturesCache();
  const { factory, getCreatedCount } = createMockStripCanvasFactory();
  const texturesAfdian = getStubStripTextures("afdian", factory);
  const texturesAfdianCached = getStubStripTextures("afdian", factory);
  assert.ok(texturesAfdian);
  assert.equal(texturesAfdianCached, texturesAfdian, "strip textures must be cached per platform");
  assert.equal(getCreatedCount(), 3, "only holo + creaseLight + creaseShadow strips created once");

  const texturesKofi = getStubStripTextures("kofi", factory);
  assert.ok(texturesKofi);
  assert.equal(getCreatedCount(), 4, "crease strips are shared across platforms");

  const offscreen = { width: 176, height: 220 } as HTMLCanvasElement;
  const baselineMinDraws = 254;

  for (const progress of [0.44, 0.45, 0.462]) {
    const mock = createMockCanvasContext();
    drawStubFrame({
      ctx: mock.ctx,
      canvasWidth: 320,
      canvasHeight: 364,
      offscreen,
      width: 88,
      height: 110,
      dpr: 2,
      effectiveProgress: progress,
      pointerXNorm: 0.65,
      textures: texturesAfdian as StubStripTextures,
    });

    const s = mock.stats();
    assert.equal(s.createLinearGradientCalls, 0, "no per-frame createLinearGradient");
    assert.equal(s.addColorStopCalls, 0, "no per-frame addColorStop");
    assert.equal(s.fillRectCalls, 0, "no per-frame fillRect gradient fills");

    const reduction = (baselineMinDraws - s.totalDrawCalls) / baselineMinDraws;
    assert.ok(
      reduction > 0.6,
      `expected >60% draw-call reduction at progress=${progress}, got ${(reduction * 100).toFixed(1)}% (${s.totalDrawCalls} calls)`,
    );

    // Verify flat bottom region was merged into a single tall offscreen drawImage
    const offscreenDraws = s.drawImages.filter((call) => call.source === offscreen);
    const sampleRows = getSampleRows(110);
    const singleRowH = 110 / sampleRows;
    const flatBottomDraw = offscreenDraws.at(-1);
    assert.ok(flatBottomDraw);
    assert.ok(
      flatBottomDraw.dh > singleRowH * 4,
      `expected merged flat bottom height > ${(singleRowH * 4).toFixed(1)}px, got ${flatBottomDraw.dh.toFixed(1)}px`,
    );
    assert.equal(
      offscreenDraws.length < sampleRows,
      true,
      "flat bottom rows must be merged rather than sliced row-by-row",
    );
  }

  resetStubStripTexturesCache();
});

test("sponsor-page and sponsor-ticket-stub preserve layout reuse and context caching invariants", () => {
  // sponsor-page.tsx must reuse applyTiltVariables return value instead of calling getBoundingClientRect again
  assert.match(
    sponsorPageSource,
    /const sample = applyTiltVariables\(event\.currentTarget, event\);/,
  );
  assert.doesNotMatch(sponsorPageSource, /getBoundingClientRect\(/);
  assert.match(sponsorPageSource, /lastPullRef/);

  // sponsor-ticket-stub.tsx must reuse shared prefersReducedMotion and cache 2D context
  assert.match(sponsorStubSource, /import \{ prefersReducedMotion \} from "@\/lib\/tilt-3d";/);
  assert.match(sponsorStubSource, /ctxRef\.current/);
});
