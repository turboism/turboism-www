import test from "node:test";
import assert from "node:assert/strict";

const moduleUrl = new URL("../../src/lib/releases/download-counts.mjs", import.meta.url);
async function implementation() {
  const exists = await import("node:fs").then((fs) => fs.existsSync(moduleUrl));
  assert.equal(exists, true, "The download statistics client must exist");
  return import(moduleUrl.href);
}
const sample = (version = "1.2.3") => ({
  schemaVersion: 1,
  status: "ready",
  version,
  tag: "v" + version,
  unit: "download_requests",
  total: 1234,
  official: { count: 200, since: "2026-09-11T00:00:00.000Z", dedupWindowSeconds: 1800 },
  github: { count: 1034, asOf: "2026-09-11T00:01:00.000Z" },
  asOf: "2026-09-11T00:01:00.000Z",
});
test("statistics bind to the exact version and validate totals, dates and source counts", async () => {
  const { validateDownloadCounts } = await implementation();
  assert.deepEqual(validateDownloadCounts(sample(), "1.2.3"), sample());
  for (const mutate of [
    (s) => (s.version = "2.0.0"),
    (s) => (s.tag = "v2.0.0"),
    (s) => s.total++,
    (s) => (s.github.count = -1),
    (s) => (s.official.count = "200"),
    (s) => (s.official.since = "bad"),
    (s) => (s.total = Number.MAX_SAFE_INTEGER + 1),
  ]) {
    const s = sample();
    mutate(s);
    assert.throws(() => validateDownloadCounts(s, "1.2.3"));
  }
});
test("accepts the daily official deduplication window returned by the API", async () => {
  const { validateDownloadCounts } = await implementation();
  const daily = sample();
  daily.official.dedupWindowSeconds = 86400;
  assert.equal(validateDownloadCounts(daily, "1.2.3").official.dedupWindowSeconds, 86400);
  const unknown = sample();
  unknown.official.dedupWindowSeconds = 60;
  assert.throws(() => validateDownloadCounts(unknown, "1.2.3"));
});
test("historical four-file statistics retain authoritative source totals", async () => {
  const { validateDownloadCounts, loadCumulativeDownloadCount } = await implementation();
  const historical = sample();
  historical.assets = [
    "TurboismInstaller-1.2.3.exe",
    "TurboismInstaller-1.2.3.jar",
    "turboism-1.2.3-full.zip",
    "turboism-1.2.3-lite.zip",
  ].map((name, index) => ({
    name,
    key: `files/${"a".repeat(64)}/${name}`,
    sha256: "a".repeat(64),
    official: index === 0 ? historical.official.count : 0,
    github: index === 0 ? historical.github.count : 0,
    total: index === 0 ? historical.total : 0,
  }));
  assert.equal(validateDownloadCounts(historical, historical.version).total, historical.total);
  assert.equal(
    await loadCumulativeDownloadCount(async (url) =>
      url.startsWith(releasesUrl)
        ? Response.json([historicalRelease(historical.version)])
        : Response.json(historical),
    ),
    historical.total,
  );
});
test("real zero is not missing; partial or failed totals remain unknown", async () => {
  const { validateDownloadCounts } = await implementation();
  const zero = sample();
  zero.total = 0;
  zero.official.count = 0;
  zero.github.count = 0;
  assert.equal(validateDownloadCounts(zero, "1.2.3").total, 0);
  const partial = sample();
  partial.total = null;
  partial.github.count = null;
  partial.github.asOf = null;
  partial.status = "partial";
  assert.equal(validateDownloadCounts(partial, "1.2.3").official.count, 200);
  assert.equal(validateDownloadCounts(partial, "1.2.3").total, null);
  assert.throws(() => validateDownloadCounts({ ...partial, total: 200 }, "1.2.3"));
});
test("loader uses the independent API; malformed and error replies cannot break release downloads", async () => {
  const { loadDownloadCounts } = await implementation();
  const calls = [];
  const data = await loadDownloadCounts("1.2.3", async (url) => {
    calls.push(url);
    return Response.json(sample());
  });
  assert.equal(data.total, 1234);
  assert.deepEqual(calls, ["https://api.turboism.dev/v1/downloads/1.2.3.json"]);
  for (const reply of [
    () => new Response("Blocked", { status: 503 }),
    () => Response.json({ ...sample(), version: "0.0.1" }),
    () => new Response("<html>", { headers: { "Content-Type": "text/html" } }),
  ]) {
    assert.equal(await loadDownloadCounts("1.2.3", async () => reply()), null);
  }
  let fetched = false;
  assert.equal(
    await loadDownloadCounts("../health", async () => {
      fetched = true;
      return Response.json(sample());
    }),
    null,
  );
  assert.equal(fetched, false);
});
test("late responses after cancellation are ignored", async () => {
  const { loadDownloadCounts } = await implementation();
  const controller = new AbortController();
  const value = loadDownloadCounts(
    "1.2.3",
    async () => {
      controller.abort();
      return Response.json(sample());
    },
    controller.signal,
  );
  assert.equal(await value, null);
});

test("loadChannelDownloadCount fetches release for the channel and resolves its total count", async () => {
  const { loadChannelDownloadCount } = await implementation();
  const fetcher = async (url) => {
    if (url === "https://api.turboism.dev/v1/releases/beta.json") {
      return Response.json({ status: "ready", release: { version: "1.3.0-beta.1" } });
    }
    if (url === "https://api.turboism.dev/v1/downloads/1.3.0-beta.1.json") {
      return Response.json(sample("1.3.0-beta.1"));
    }
    return new Response("Not Found", { status: 404 });
  };
  const count = await loadChannelDownloadCount("beta", fetcher);
  assert.equal(count, 1234);
});

const releasesUrl = "https://api.github.com/repos/turboism/Turboism/releases?per_page=100&page=";
const historicalRelease = (version, downloads = 7) => ({
  tag_name: `v${version}`,
  draft: false,
  assets: [
    { name: `TurboismInstaller-${version}.exe`, download_count: downloads },
    { name: `TurboismInstaller-${version}.exe.sha256`, download_count: 999 },
    { name: `turboism-sdk-${version}.jar`, download_count: 999 },
  ],
});

test("cumulative downloads include paginated historical and nightly releases once without a fixed base", async () => {
  const { loadCumulativeDownloadCount } = await implementation();
  const current = historicalRelease("1.2.3");
  const historical = historicalRelease("0.44.0");
  historical.assets.push({ name: "turboism-0.44.0-full.zip", download_count: 3 });
  const nightly = historicalRelease("1.3.0-0.nightly.1");
  const calls = [];
  const fetcher = async (url) => {
    calls.push(url);
    if (url === releasesUrl + 1)
      return Response.json([current, historical], {
        headers: { Link: `<${releasesUrl}2>; rel="next"` },
      });
    if (url === releasesUrl + 2)
      return Response.json([historical, nightly, { ...historicalRelease("9.0.0"), draft: true }]);
    if (url.endsWith("/1.2.3.json")) return Response.json(sample());
    return new Response(null, { status: 404 });
  };
  assert.equal(await loadCumulativeDownloadCount(fetcher), 1251);
  assert.equal(calls.filter((url) => url.endsWith("/0.44.0.json")).length, 1);
  assert.ok(!calls.some((url) => url.includes("/v1/releases/")));
});

test("cumulative downloads preserve zero and reject incomplete or malformed statistics", async () => {
  const { loadCumulativeDownloadCount } = await implementation();
  const listing = [historicalRelease("1.2.3", 0)];
  const missing = () => new Response(null, { status: 404 });
  assert.equal(
    await loadCumulativeDownloadCount(async (url) =>
      url.startsWith(releasesUrl) ? Response.json(listing) : missing(),
    ),
    0,
  );
  for (const failure of [
    () => new Response(null, { status: 503 }),
    () =>
      Response.json({
        ...sample(),
        status: "partial",
        total: null,
        github: { count: null, asOf: null },
      }),
    () => Response.json({ ...sample(), total: -1 }),
  ]) {
    assert.equal(
      await loadCumulativeDownloadCount(async (url) =>
        url.startsWith(releasesUrl) ? Response.json(listing) : failure(),
      ),
      null,
    );
  }
  assert.equal(
    await loadCumulativeDownloadCount(async () => Response.json({ message: "Rate limited" })),
    null,
  );
  const controller = new AbortController();
  assert.equal(
    await loadCumulativeDownloadCount(async () => {
      controller.abort();
      return Response.json(listing);
    }, controller.signal),
    null,
  );
});

test("cumulative downloads refresh historical GitHub counts and preserve the internal baseline", async () => {
  const { loadCumulativeDownloadCount } = await implementation();
  const statistics = sample();
  statistics.github.internalBaseline = 100;
  const fetcher = async (url) =>
    url.startsWith(releasesUrl)
      ? Response.json([historicalRelease(statistics.version, 2000)])
      : Response.json(statistics);
  assert.equal(await loadCumulativeDownloadCount(fetcher), 2100);
  statistics.github.internalBaseline = -1;
  assert.equal(await loadCumulativeDownloadCount(fetcher), null);
});

test("cumulative downloads send optional GITHUB_TOKEN Authorization header and configurable cache mode", async () => {
  const { loadCumulativeDownloadCount } = await implementation();
  const seen = [];
  const fetcher = async (url, init) => {
    seen.push({ url, headers: init?.headers, cache: init?.cache });
    if (url.startsWith(releasesUrl)) return Response.json([historicalRelease("1.2.3")]);
    return Response.json(sample("1.2.3"));
  };

  assert.equal(
    await loadCumulativeDownloadCount(fetcher, undefined, {
      githubToken: "ghp_test_token_123",
      cache: "default",
    }),
    1234,
  );
  const githubCall = seen.find((call) => call.url.startsWith(releasesUrl));
  const versionCall = seen.find((call) => call.url.endsWith("/1.2.3.json"));
  assert.equal(githubCall?.headers?.Authorization, "Bearer ghp_test_token_123");
  assert.equal(versionCall?.cache, "default");

  seen.length = 0;
  assert.equal(await loadCumulativeDownloadCount(fetcher, undefined, { githubToken: "" }), 1234);
  const unauthCall = seen.find((call) => call.url.startsWith(releasesUrl));
  const defaultCacheCall = seen.find((call) => call.url.endsWith("/1.2.3.json"));
  assert.equal(unauthCall?.headers?.Authorization, undefined);
  assert.equal(defaultCacheCall?.cache, "no-store");
});

test("bounded worker pool of 8 reduces wall-clock time vs waves of 4 across 2 pages and 40 versions with identical sum", async () => {
  const { loadCumulativeDownloadCount } = await implementation();
  const versions = Array.from(
    { length: 40 },
    (_, index) => `1.${Math.floor(index / 10)}.${index % 10}`,
  );
  const page1 = versions
    .slice(0, 20)
    .map((version, index) => historicalRelease(version, 10 + index));
  const page2 = versions.slice(20).map((version, index) => historicalRelease(version, 30 + index));

  const versionDelayMs = (version) => {
    const idx = versions.indexOf(version);
    // Every 4th version is slower to expose head-of-line blocking in sequential waves of 4.
    return idx % 4 === 0 ? 30 : 8;
  };

  let active = 0;
  let peak = 0;
  const makeFetcher = () => async (url) => {
    if (url === releasesUrl + 1) {
      await new Promise((r) => setTimeout(r, 10));
      return Response.json(page1, { headers: { Link: `<${releasesUrl}2>; rel="next"` } });
    }
    if (url === releasesUrl + 2) {
      await new Promise((r) => setTimeout(r, 10));
      return Response.json(page2);
    }
    const version = url.split("/").pop().slice(0, -5);
    active++;
    if (active > peak) peak = active;
    await new Promise((r) => setTimeout(r, versionDelayMs(version)));
    active--;
    const idx = versions.indexOf(version);
    const total = 100 + idx;
    const stats = sample(version);
    stats.official.count = 40;
    stats.github.count = total - 40;
    stats.total = total;
    return Response.json(stats);
  };

  // Baseline: simulate sequential waves of 4 over the exact same 2 pages and 40 versions.
  const waveFetcher = makeFetcher();
  const waveStart = performance.now();
  const page1Res = await waveFetcher(releasesUrl + 1);
  const page1Data = await page1Res.json();
  const page2Res = await waveFetcher(releasesUrl + 2);
  const page2Data = await page2Res.json();
  const allVersions = [...page1Data, ...page2Data].map((r) => r.tag_name.slice(1));
  let waveTotal = 0;
  for (let offset = 0; offset < allVersions.length; offset += 4) {
    const batch = await Promise.all(
      allVersions.slice(offset, offset + 4).map(async (v) => {
        const res = await waveFetcher(`https://api.turboism.dev/v1/downloads/${v}.json`);
        return (await res.json()).total;
      }),
    );
    for (const value of batch) waveTotal += value;
  }
  const waveDurationMs = performance.now() - waveStart;

  // Worker pool of 8 (default concurrency).
  active = 0;
  peak = 0;
  const poolStart = performance.now();
  const poolTotal = await loadCumulativeDownloadCount(makeFetcher(), undefined, {
    githubToken: "",
  });
  const poolDurationMs = performance.now() - poolStart;

  assert.equal(poolTotal, waveTotal);
  assert.equal(peak, 8, `Expected peak concurrency of 8 workers, saw ${peak}`);
  assert.ok(
    poolDurationMs < waveDurationMs,
    `Expected worker pool (${poolDurationMs.toFixed(1)}ms) to be faster than waves of 4 (${waveDurationMs.toFixed(1)}ms)`,
  );
});
