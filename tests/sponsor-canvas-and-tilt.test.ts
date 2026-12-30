import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  applyTiltVariables,
  prefersReducedMotion,
  primeTiltRect,
  resetReducedMotionCache,
  resetTiltCache,
  resetTiltVariables,
} from "../src/lib/tilt-3d";
import {
  drawStubFrame,
  getSampleRows,
  getStubStripTextures,
  resetStubStripTexturesCache,
  type StubStripTextures,
} from "../src/components/sponsor-ticket-stub-renderer";
import { createTicketStubCanvasController } from "../src/components/sponsor-ticket-stub-controller";
import {
  ContributorsUnavailableError,
  createSharedContributorsLoader,
  fetchReadyContributors,
  loadContributorsFromUpstream,
  SHARED_CONTRIBUTORS_CACHE_KEY,
  SHARED_CONTRIBUTORS_FAILURE_TTL_MS,
  SHARED_CONTRIBUTORS_REVALIDATE_SECONDS,
  UPSTREAM_CONTRIBUTORS_URL,
} from "../src/lib/cached-contributors";

const sponsorRouteSource = readFileSync(
  new URL("../src/app/sponsor/page.tsx", import.meta.url),
  "utf8",
);
const sponsorPageSource = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);
const sponsorStubSource = readFileSync(
  new URL("../src/components/sponsor-ticket-stub.tsx", import.meta.url),
  "utf8",
);
const sponsorCssSource = readFileSync(
  new URL("../src/components/sponsor-page.module.css", import.meta.url),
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
    resetTiltCache();
    fn();
  } finally {
    resetReducedMotionCache();
    resetTiltCache();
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
      assert.deepEqual(ops, [
        "read",
        "write:--rx",
        "write:--ry",
        "write:--mx",
        "write:--my",
        "write:--tx",
        "write:--ty",
      ]);
      assert.equal(props.get("--rx"), "4.00deg");
      assert.equal(props.get("--ry"), "4.00deg");
      assert.equal(props.get("--mx"), "75.0%");
      assert.equal(props.get("--my"), "25.0%");
      assert.equal(props.get("--tx"), "25.0%");
      assert.equal(props.get("--ty"), "-25.0%");

      // Second pointermove reuses cached matchMedia and cached DOMRect without re-reading layout
      ops.length = 0;
      const sample2 = applyTiltVariables(element, {
        clientX: 150,
        clientY: 100,
      } as ReactPointerEvent<HTMLElement>);
      assert.ok(sample2);
      assert.equal(sample2.ratioX, 0.25);
      assert.equal(sample2.ratioY, 0.5);
      assert.equal(sample2.rect, rect);
      assert.equal(matchMediaCalls, 1);
      assert.deepEqual(ops, [
        "write:--rx",
        "write:--ry",
        "write:--mx",
        "write:--my",
        "write:--tx",
        "write:--ty",
      ]);
      assert.equal(props.get("--tx"), "-25.0%");
      assert.equal(props.get("--ty"), "0.0%");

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

test("applyTiltVariables caches DOMRect via primeTiltRect, invalidates on resize/scroll, and batches writes into one rAF", () => {
  const mql = createMockMediaQueryList(false);
  const windowListeners = new Map<
    string,
    Array<{ listener: () => void; options?: AddEventListenerOptions | boolean }>
  >();
  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  const canceledRafIds: number[] = [];

  const mockWindow = {
    matchMedia: () => mql,
    addEventListener(
      type: string,
      listener: () => void,
      options?: AddEventListenerOptions | boolean,
    ) {
      const list = windowListeners.get(type) ?? [];
      list.push({ listener, options });
      windowListeners.set(type, list);
    },
    removeEventListener(type: string, listener: () => void) {
      const list = windowListeners.get(type);
      if (!list) return;
      windowListeners.set(
        type,
        list.filter((entry) => entry.listener !== listener),
      );
    },
    requestAnimationFrame(cb: FrameRequestCallback) {
      const id = nextRafId;
      nextRafId += 1;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id: number) {
      canceledRafIds.push(id);
      rafQueue.delete(id);
    },
  };

  const dispatchWindowEvent = (type: string) => {
    for (const entry of windowListeners.get(type) ?? []) {
      entry.listener();
    }
  };

  const flushRaf = () => {
    const entries = [...rafQueue.entries()];
    rafQueue.clear();
    for (const [, cb] of entries) {
      cb(16);
    }
  };

  withMockWindow(mockWindow, () => {
    let rectReads = 0;
    let currentRect = { left: 100, top: 50, width: 200, height: 100 } as DOMRect;
    const writes: Array<[string, string]> = [];
    const props = new Map<string, string>();
    const element = {
      getBoundingClientRect() {
        rectReads += 1;
        return currentRect;
      },
      style: {
        setProperty(name: string, value: string) {
          writes.push([name, value]);
          props.set(name, value);
        },
      },
    } as unknown as HTMLElement;

    // 1. primeTiltRect pre-warms DOMRect and registers passive resize + capture scroll listeners
    const primed = primeTiltRect(element);
    assert.equal(primed, currentRect);
    assert.equal(rectReads, 1);
    assert.equal(windowListeners.get("resize")?.length, 1);
    assert.deepEqual(windowListeners.get("resize")?.[0]?.options, { passive: true });
    assert.equal(windowListeners.get("scroll")?.length, 1);
    assert.deepEqual(windowListeners.get("scroll")?.[0]?.options, {
      passive: true,
      capture: true,
    });

    // 2. Multiple pointermove calls in one frame reuse cached rect and schedule only one rAF
    const sample1 = applyTiltVariables(
      element,
      { clientX: 250, clientY: 75 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    const sample2 = applyTiltVariables(
      element,
      { clientX: 150, clientY: 100 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    const sample3 = applyTiltVariables(
      element,
      { clientX: 300, clientY: 50 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    assert.ok(sample1 && sample2 && sample3);
    assert.equal(sample1.ratioX, 0.75);
    assert.equal(sample2.ratioX, 0.25);
    assert.equal(sample3.ratioX, 1);
    assert.equal(sample3.ratioY, 0);
    assert.equal(rectReads, 1, "subsequent pointermoves must reuse primed DOMRect");
    assert.equal(rafQueue.size, 1, "same-frame pointermoves must coalesce into a single rAF");
    assert.equal(writes.length, 0, "style writes must defer until rAF flushes");

    flushRaf();
    assert.equal(writes.length, 6, "flushed rAF must write only the latest 6 CSS variables");
    assert.equal(props.get("--rx"), "8.00deg");
    assert.equal(props.get("--ry"), "8.00deg");
    assert.equal(props.get("--mx"), "100.0%");
    assert.equal(props.get("--my"), "0.0%");
    assert.equal(props.get("--tx"), "50.0%");
    assert.equal(props.get("--ty"), "-50.0%");

    // 3. scroll invalidates cached DOMRect so next pointermove re-measures once
    currentRect = { left: 100, top: 20, width: 200, height: 100 } as DOMRect;
    dispatchWindowEvent("scroll");
    const afterScroll = applyTiltVariables(
      element,
      { clientX: 200, clientY: 70 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    assert.ok(afterScroll);
    assert.equal(rectReads, 2);
    assert.equal(afterScroll.rect, currentRect);
    assert.equal(afterScroll.ratioX, 0.5);
    assert.equal(afterScroll.ratioY, 0.5);
    flushRaf();

    // 4. resize invalidates cached DOMRect as well
    currentRect = { left: 0, top: 0, width: 400, height: 200 } as DOMRect;
    dispatchWindowEvent("resize");
    const afterResize = applyTiltVariables(
      element,
      { clientX: 200, clientY: 100 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    assert.ok(afterResize);
    assert.equal(rectReads, 3);
    assert.equal(afterResize.rect, currentRect);

    // 5. resetTiltVariables cancels pending rAF, clears cached DOMRect, and writes neutral values
    writes.length = 0;
    assert.equal(rafQueue.size, 1);
    resetTiltVariables(element);
    assert.equal(rafQueue.size, 0, "resetTiltVariables must cancel queued rAF");
    assert.equal(canceledRafIds.length, 1);
    assert.equal(writes.length, 6);
    assert.equal(props.get("--rx"), "0deg");
    assert.equal(props.get("--ry"), "0deg");
    assert.equal(props.get("--mx"), "50%");
    assert.equal(props.get("--my"), "50%");
    assert.equal(props.get("--tx"), "0%");
    assert.equal(props.get("--ty"), "0%");

    // Flushing after reset must not overwrite neutral values
    writes.length = 0;
    flushRaf();
    assert.equal(writes.length, 0);

    // Next pointermove re-measures because resetTiltVariables cleared the cached rect
    const afterReset = applyTiltVariables(
      element,
      { clientX: 300, clientY: 50 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    assert.ok(afterReset);
    assert.equal(rectReads, 4);
    assert.equal(rafQueue.size, 1);

    // 6. Switching prefersReducedMotion to true cancels pending rAF and returns null
    writes.length = 0;
    mql.dispatchChange(true);
    const reducedSample = applyTiltVariables(
      element,
      { clientX: 100, clientY: 50 } as ReactPointerEvent<HTMLElement>,
      8,
    );
    assert.equal(reducedSample, null);
    assert.equal(rafQueue.size, 0, "reduced motion must cancel queued rAF");
    assert.equal(canceledRafIds.length, 2);
    flushRaf();
    assert.equal(writes.length, 0);

    // 7. Zero-sized rect returns null and does not poison cache for later valid measurements
    mql.dispatchChange(false);
    resetTiltVariables(element);
    currentRect = { left: 0, top: 0, width: 0, height: 0 } as DOMRect;
    assert.equal(primeTiltRect(element), null);
    assert.equal(
      applyTiltVariables(element, { clientX: 10, clientY: 10 } as ReactPointerEvent<HTMLElement>),
      null,
    );
    currentRect = { left: 0, top: 0, width: 100, height: 100 } as DOMRect;
    const recovered = applyTiltVariables(element, {
      clientX: 50,
      clientY: 50,
    } as ReactPointerEvent<HTMLElement>);
    assert.ok(recovered);
    assert.equal(recovered.ratioX, 0.5);
    assert.equal(recovered.ratioY, 0.5);
  });

  // resetTiltCache called in withMockWindow finally must detach global listeners
  assert.equal(windowListeners.get("resize")?.length, 0);
  assert.equal(windowListeners.get("scroll")?.length, 0);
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

test("server-side cached contributors loader sanitizes payloads, degrades safely on errors/timeouts, and cools down failures", async () => {
  assert.equal(UPSTREAM_CONTRIBUTORS_URL, "https://thanks.turboism.dev/thanks/contributors.json");
  assert.deepEqual(SHARED_CONTRIBUTORS_CACHE_KEY, ["turboism-contributors-v1"]);
  assert.ok(
    SHARED_CONTRIBUTORS_REVALIDATE_SECONDS >= 60 && SHARED_CONTRIBUTORS_REVALIDATE_SECONDS <= 600,
  );
  assert.ok(
    SHARED_CONTRIBUTORS_FAILURE_TTL_MS > 0 &&
      SHARED_CONTRIBUTORS_FAILURE_TTL_MS < SHARED_CONTRIBUTORS_REVALIDATE_SECONDS * 1000,
  );

  // Ready response sanitizes and deduplicates contributors
  const ready = await loadContributorsFromUpstream({
    fetchImpl: async () =>
      new Response(
        JSON.stringify([
          { name: "Alice", profileUrl: "https://example.com/alice" },
          { name: "Alice", profileUrl: "https://example.com/dup" },
          { name: "Bob", profileUrl: "javascript:alert(1)" },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
  });
  assert.equal(ready.status, "ready");
  assert.deepEqual(ready.contributors, [
    { name: "Alice", profileUrl: "https://example.com/alice" },
    { name: "Bob" },
  ]);

  // Non-200 status degrades safely to unavailable
  const httpError = await loadContributorsFromUpstream({
    fetchImpl: async () => new Response("upstream error", { status: 503 }),
  });
  assert.deepEqual(httpError, { status: "unavailable", contributors: [] });

  // Non-array JSON payload degrades safely to unavailable
  const malformed = await loadContributorsFromUpstream({
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: "unexpected" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  });
  assert.deepEqual(malformed, { status: "unavailable", contributors: [] });

  // Timeout aborts hanging fetch and degrades safely to unavailable
  let aborted = false;
  const timedOut = await loadContributorsFromUpstream({
    timeoutMs: 15,
    fetchImpl: (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          aborted = true;
          reject(new DOMException("Aborted", "AbortError"));
        });
      }),
  });
  assert.equal(aborted, true, "hanging upstream fetch must be aborted on timeout");
  assert.deepEqual(timedOut, { status: "unavailable", contributors: [] });

  // fetchReadyContributors throws on unavailable so unstable_cache does not cache transient failures
  assert.deepEqual(await fetchReadyContributors(async () => ready), ready);
  await assert.rejects(
    () => fetchReadyContributors(async () => httpError),
    (error: unknown) =>
      error instanceof ContributorsUnavailableError && error.result.status === "unavailable",
  );

  // createSharedContributorsLoader short-caches failures and recovers after cooldown TTL
  let clock = 1_000;
  let calls = 0;
  let shouldFail = true;
  const load = createSharedContributorsLoader({
    now: () => clock,
    failureTtlMs: 30_000,
    loadCached: async () => {
      calls += 1;
      if (shouldFail) {
        throw new ContributorsUnavailableError({ status: "unavailable", contributors: [] });
      }
      return ready;
    },
  });

  assert.equal((await load()).status, "unavailable");
  assert.equal(calls, 1);

  clock += 10_000;
  assert.equal((await load()).status, "unavailable");
  assert.equal(calls, 1, "requests within cooldown window must reuse failure fallback");

  clock += 25_000;
  shouldFail = false;
  const recovered = await load();
  assert.equal(recovered.status, "ready");
  assert.equal(recovered.contributors.length, 2);
  assert.equal(calls, 2);
});

test("sponsor route prefetches supporters on the server and removes client-side no-store fetch", () => {
  assert.match(sponsorRouteSource, /getSharedContributors\(\)/);
  assert.match(sponsorRouteSource, /Promise\.all\(\[/);
  assert.match(sponsorRouteSource, /initialSupporters=/);
  assert.match(sponsorRouteSource, /initialTotalSupporters=/);
  assert.doesNotMatch(sponsorPageSource, /cache:\s*['"]no-store['"]/);
  assert.doesNotMatch(sponsorPageSource, /CONTRIBUTORS_JSON_URL/);
});

test("createTicketStubCanvasController does not recreate ResizeObserver or reallocate canvases when ticketNumber changes", () => {
  let observerConstructions = 0;
  let observerDisconnects = 0;
  const observerState: { callback: ResizeObserverCallback | null } = { callback: null };

  class MockResizeObserver {
    constructor(cb: ResizeObserverCallback) {
      observerConstructions += 1;
      observerState.callback = cb;
    }
    observe() {}
    unobserve() {}
    disconnect() {
      observerDisconnects += 1;
    }
  }

  let rectReads = 0;
  let currentRect = { width: 88, height: 110 } as DOMRect;
  const stage = {
    getBoundingClientRect() {
      rectReads += 1;
      return currentRect;
    },
  };

  let canvasWidthSets = 0;
  let canvasHeightSets = 0;
  let canvasWidth = 0;
  let canvasHeight = 0;
  const canvasMock = createMockCanvasContext();
  const canvas = {
    style: { width: "", height: "" } as CSSStyleDeclaration,
    get width() {
      return canvasWidth;
    },
    set width(value: number) {
      canvasWidthSets += 1;
      canvasWidth = value;
    },
    get height() {
      return canvasHeight;
    },
    set height(value: number) {
      canvasHeightSets += 1;
      canvasHeight = value;
    },
    getContext: () => canvasMock.ctx,
  };

  let offscreenWidthSets = 0;
  let offscreenHeightSets = 0;
  let offscreenWidth = 0;
  let offscreenHeight = 0;
  const offscreenMock = createMockCanvasContext();
  const offscreen = {
    get width() {
      return offscreenWidth;
    },
    set width(value: number) {
      offscreenWidthSets += 1;
      offscreenWidth = value;
    },
    get height() {
      return offscreenHeight;
    },
    set height(value: number) {
      offscreenHeightSets += 1;
      offscreenHeight = value;
    },
    getContext: () => offscreenMock.ctx,
  };

  const paintedTicketNumbers: string[] = [];
  let renderCalls = 0;
  const sizeRef = { current: { width: 88, height: 110, dpr: 2 } };
  const ctxRef = { current: null as CanvasRenderingContext2D | null };

  const controller = createTicketStubCanvasController({
    stage,
    canvas,
    offscreen,
    sizeRef,
    ctxRef,
    initialCopy: { platformId: "afdian", index: "01", ticketNumber: "" },
    onRender: () => {
      renderCalls += 1;
    },
    getDevicePixelRatio: () => 2,
    getCurrentDate: () => "2026.12.29",
    paintOffscreen: (_ctx, _dpr, _w, _h, _platformId, _index, ticketNumber) => {
      paintedTicketNumbers.push(ticketNumber);
    },
    ResizeObserverCtor: MockResizeObserver as unknown as typeof ResizeObserver,
  });

  // 1. Initial mount observes once, allocates buffers once, and paints once
  controller.mount();
  assert.equal(observerConstructions, 1);
  assert.equal(observerDisconnects, 0);
  assert.equal(rectReads, 1);
  assert.equal(canvasWidthSets, 1);
  assert.equal(canvasHeightSets, 1);
  assert.equal(offscreenWidthSets, 1);
  assert.equal(offscreenHeightSets, 1);
  assert.deepEqual(paintedTicketNumbers, [""]);
  assert.equal(renderCalls, 1);

  // 2. Same copy update is a no-op
  controller.updateCopy({ platformId: "afdian", index: "01", ticketNumber: "" });
  assert.equal(paintedTicketNumbers.length, 1);
  assert.equal(renderCalls, 1);

  // 3. Updating ticketNumber repaints offscreen + renders WITHOUT recreating observer or reallocating canvas buffers
  controller.updateCopy({ platformId: "afdian", index: "01", ticketNumber: "#42" });
  controller.updateCopy({ platformId: "afdian", index: "01", ticketNumber: "#43" });
  assert.equal(observerConstructions, 1, "ticketNumber change must not recreate ResizeObserver");
  assert.equal(observerDisconnects, 0, "ticketNumber change must not disconnect ResizeObserver");
  assert.equal(rectReads, 1, "ticketNumber change must not re-measure bounding rect");
  assert.equal(canvasWidthSets, 1, "ticketNumber change must not reset canvas.width");
  assert.equal(canvasHeightSets, 1, "ticketNumber change must not reset canvas.height");
  assert.equal(offscreenWidthSets, 1, "ticketNumber change must not reset offscreen.width");
  assert.equal(offscreenHeightSets, 1, "ticketNumber change must not reset offscreen.height");
  assert.deepEqual(paintedTicketNumbers, ["", "#42", "#43"]);
  assert.equal(renderCalls, 3);

  // 4. ResizeObserver callback with unchanged dimensions does not reallocate buffers
  observerState.callback?.([], {} as ResizeObserver);
  assert.equal(rectReads, 2);
  assert.equal(canvasWidthSets, 1);
  assert.equal(offscreenWidthSets, 1);
  assert.equal(renderCalls, 3);

  // 5. ResizeObserver callback with changed dimensions reallocates once and repaints with latest ticketNumber
  currentRect = { width: 66, height: 76 } as DOMRect;
  observerState.callback?.([], {} as ResizeObserver);
  assert.equal(canvasWidthSets, 2);
  assert.equal(canvasHeightSets, 2);
  assert.equal(offscreenWidthSets, 2);
  assert.equal(offscreenHeightSets, 2);
  assert.deepEqual(paintedTicketNumbers, ["", "#42", "#43", "#43"]);
  assert.equal(renderCalls, 4);

  controller.disconnect();
  assert.equal(observerDisconnects, 1);
});

test("sponsor-page.module.css uses composited highlight transforms and avoids expensive hover filter/SVG/blur paths", () => {
  // No 6-layer drop-shadow hover filter or filter transition on .platformItem
  assert.doesNotMatch(
    sponsorCssSource,
    /\.platformItem:hover,\s*\.platformItem:focus-within\s*\{\s*filter:/,
  );
  assert.doesNotMatch(sponsorCssSource, /transition:\s*filter\b/);

  // No real-time SVG feTurbulence or 18px runtime blur
  assert.doesNotMatch(sponsorCssSource, /feTurbulence/);
  assert.doesNotMatch(sponsorCssSource, /blur\(18px\)/);

  // Highlight layers must not animate background-position or move radial-gradient centers with --mx/--my
  assert.doesNotMatch(sponsorCssSource, /background-position:\s*[^;]*var\(--mx\)/);
  assert.doesNotMatch(sponsorCssSource, /radial-gradient\([^)]*var\(--mx\)/);
  assert.doesNotMatch(sponsorCssSource, /transition:[^;]*background-position/);

  // Highlight layers use GPU-composited translate3d driven by --tx/--ty
  assert.match(sponsorCssSource, /\.cardHolo[\s\S]*?translate3d\(calc\(var\(--tx\)/);
  assert.match(sponsorCssSource, /\.cardSparkle[\s\S]*?translate3d\(calc\(var\(--tx\)/);
  assert.match(sponsorCssSource, /\.cardSheen[\s\S]*?translate3d\(calc\(var\(--tx\)/);
});
