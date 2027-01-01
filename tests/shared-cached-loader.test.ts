import assert from "node:assert/strict";
import test from "node:test";
import {
  createSharedCachedLoader,
  fetchReadyResource,
  SharedResourceUnavailableError,
  type SharedLoadResult,
} from "../src/lib/shared-cached-loader";

interface SampleResource extends SharedLoadResult {
  readonly items: readonly string[];
  readonly fetchedAt: string;
}

class SampleUnavailableError extends SharedResourceUnavailableError<SampleResource> {
  constructor(result: SampleResource) {
    super("Sample resource unavailable", result, "SampleUnavailableError");
  }
}

const readySample: SampleResource = {
  status: "ready",
  items: ["alpha", "beta"],
  fetchedAt: "2026-10-01T12:00:00.000Z",
};

const unavailableSample: SampleResource = {
  status: "unavailable",
  items: [],
  fetchedAt: "2026-10-01T12:00:00.000Z",
};

test("SharedResourceUnavailableError preserves subclass prototype chain and metadata", () => {
  const err = new SampleUnavailableError(unavailableSample);
  assert.ok(err instanceof Error);
  assert.ok(err instanceof SharedResourceUnavailableError);
  assert.ok(err instanceof SampleUnavailableError);
  assert.equal(err.name, "SampleUnavailableError");
  assert.equal(err.message, "Sample resource unavailable");
  assert.deepEqual(err.result, unavailableSample);
});

test("fetchReadyResource passes through ready results and throws on unavailable results", async () => {
  const ready = await fetchReadyResource(
    async () => readySample,
    (result) => new SampleUnavailableError(result),
  );
  assert.deepEqual(ready, readySample);

  await assert.rejects(
    () =>
      fetchReadyResource(
        async () => unavailableSample,
        (result) => new SampleUnavailableError(result),
      ),
    (error: unknown) =>
      error instanceof SampleUnavailableError &&
      error instanceof SharedResourceUnavailableError &&
      error.result === unavailableSample,
  );
});

test("createSharedCachedLoader caches unavailable errors during cooldown and clears after recovery", async () => {
  let clock = 10_000;
  let calls = 0;
  let shouldFail = true;

  const load = createSharedCachedLoader<SampleResource>({
    now: () => clock,
    failureTtlMs: 30_000,
    isUnavailableError: (error): error is SampleUnavailableError =>
      error instanceof SampleUnavailableError,
    createFallback: (timestampMs) => ({
      status: "unavailable",
      items: [],
      fetchedAt: new Date(timestampMs).toISOString(),
    }),
    loadCached: async () => {
      calls += 1;
      if (shouldFail) {
        throw new SampleUnavailableError({
          status: "unavailable",
          items: [],
          fetchedAt: new Date(clock).toISOString(),
        });
      }
      return readySample;
    },
  });

  const first = await load();
  assert.equal(first.status, "unavailable");
  assert.equal(first.fetchedAt, new Date(10_000).toISOString());
  assert.equal(calls, 1);

  // Within cooldown window: returns cached failure without invoking loadCached
  clock += 15_000;
  const duringCooldown = await load();
  assert.deepEqual(duringCooldown, first);
  assert.equal(calls, 1);

  // At exact expiration boundary (now === expiresAt): retries upstream and clears cooldown
  clock += 15_000;
  shouldFail = false;
  const recovered = await load();
  assert.deepEqual(recovered, readySample);
  assert.equal(calls, 2);

  // Subsequent calls bypass any stale cooldown state
  const steady = await load();
  assert.deepEqual(steady, readySample);
  assert.equal(calls, 3);
});

test("createSharedCachedLoader caches direct unavailable results from loadCached", async () => {
  let clock = 5_000;
  let calls = 0;

  const load = createSharedCachedLoader<SampleResource>({
    now: () => clock,
    failureTtlMs: 20_000,
    createFallback: (timestampMs) => ({
      status: "unavailable",
      items: ["fallback"],
      fetchedAt: new Date(timestampMs).toISOString(),
    }),
    loadCached: async () => {
      calls += 1;
      return unavailableSample;
    },
  });

  const first = await load();
  assert.deepEqual(first, unavailableSample);
  assert.equal(calls, 1);

  clock += 5_000;
  const cached = await load();
  assert.deepEqual(cached, unavailableSample);
  assert.equal(calls, 1);
});

test("createSharedCachedLoader invokes createFallback on unknown errors and caches fallback", async () => {
  let clock = 1_700_000_000_000;
  let calls = 0;

  const load = createSharedCachedLoader<SampleResource>({
    now: () => clock,
    failureTtlMs: 10_000,
    isUnavailableError: (error): error is SampleUnavailableError =>
      error instanceof SampleUnavailableError,
    createFallback: (timestampMs) => ({
      status: "unavailable",
      items: [],
      fetchedAt: new Date(timestampMs).toISOString(),
    }),
    loadCached: async () => {
      calls += 1;
      throw new Error("unexpected network crash");
    },
  });

  const first = await load();
  assert.deepEqual(first, {
    status: "unavailable",
    items: [],
    fetchedAt: new Date(1_700_000_000_000).toISOString(),
  });
  assert.equal(calls, 1);

  clock += 4_000;
  const duringCooldown = await load();
  assert.deepEqual(duringCooldown, first);
  assert.equal(calls, 1);

  clock += 6_000;
  const afterExpiry = await load();
  assert.equal(calls, 2);
  assert.equal(afterExpiry.fetchedAt, new Date(1_700_000_010_000).toISOString());
});

test("createSharedCachedLoader invokes createFallback on unexpected non-object or malformed results", async () => {
  let clock = 1_700_000_000_000;
  let calls = 0;

  const load = createSharedCachedLoader<SampleResource>({
    now: () => clock,
    failureTtlMs: 15_000,
    createFallback: (timestampMs) => ({
      status: "unavailable",
      items: [],
      fetchedAt: new Date(timestampMs).toISOString(),
    }),
    loadCached: async () => {
      calls += 1;
      return null as unknown as SampleResource;
    },
  });

  const first = await load();
  assert.deepEqual(first, {
    status: "unavailable",
    items: [],
    fetchedAt: new Date(1_700_000_000_000).toISOString(),
  });
  assert.equal(calls, 1);

  clock += 5_000;
  const cached = await load();
  assert.deepEqual(cached, first);
  assert.equal(calls, 1);
});
