import test from "node:test";
import assert from "node:assert/strict";
import { loadUpdateDocument, unavailable } from "../../src/lib/releases/client.mjs";
import { createResilientLoader } from "../../src/lib/releases/resilient.mjs";

test.beforeEach((t) => {
  t.mock.method(console, "warn", () => {});
});

function readyDoc(version = "1.2.3") {
  const tag = "v" + version,
    root = `https://github.com/turboism/Turboism/releases/download/${tag}/`,
    names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
  const asset = (name) => ({
    name,
    key: `files/${"a".repeat(64)}/${name}`,
    url: root + name,
    size: 1234,
    sha256: "a".repeat(64),
    mediaType: "application/octet-stream",
  });
  return {
    schemaVersion: 1,
    channel: "stable",
    status: "ready",
    updatedAt: "2026-09-01T00:00:00Z",
    release: {
      version,
      tag,
      channel: "stable",
      buildNumber: null,
      sourceRevision: "b".repeat(40),
      publishedAt: "2026-09-01T00:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Notes",
      assets: names.map((name, i) => ({
        ...asset(name),
        kind: ["windows-installer", "full"][i],
        sources: [{ id: "github", url: root + name }],
        checksum: asset(name + ".sha256"),
      })),
    },
  };
}
const json = (body, init = {}) =>
  new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" }, ...init });
function sequence(...steps) {
  let i = 0;
  const calls = [];
  const fetcher = async () => {
    calls.push(i);
    const step = steps[Math.min(i++, steps.length - 1)];
    if (step instanceof Error) throw step;
    return step();
  };
  fetcher.calls = calls;
  return fetcher;
}
const timeoutError = () => Object.assign(new Error("timed out"), { name: "TimeoutError" });

test("a transient 5xx is retried once and then succeeds", async () => {
  const fetcher = sequence(
    () => new Response("oops", { status: 502 }),
    () => json(readyDoc()),
  );
  assert.equal((await loadUpdateDocument("stable", fetcher)).status, "ready");
  assert.equal(fetcher.calls.length, 2);
});

test("timeouts and network errors are retried, then reported with a specific code", async () => {
  const slow = sequence(timeoutError());
  assert.equal((await loadUpdateDocument("stable", slow)).error.code, "TIMEOUT");
  assert.equal(slow.calls.length, 2);
  const down = sequence(new TypeError("fetch failed"));
  assert.equal((await loadUpdateDocument("stable", down)).error.code, "NETWORK");
  assert.equal(down.calls.length, 2);
});

test("permanent failures are not retried and keep distinct codes", async () => {
  const cases = [
    ["HTTP_ERROR", () => new Response("nope", { status: 404 })],
    [
      "BLOCKED",
      () =>
        new Response("<html>challenge</html>", {
          status: 403,
          headers: { "Content-Type": "text/html" },
        }),
    ],
    [
      "BLOCKED",
      () =>
        new Response("{}", {
          status: 403,
          headers: { "Content-Type": "application/json", "cf-mitigated": "challenge" },
        }),
    ],
    [
      "INVALID_RESPONSE",
      () =>
        new Response("<html></html>", { status: 200, headers: { "Content-Type": "text/html" } }),
    ],
    [
      "INVALID_RESPONSE",
      () => new Response("{not json", { headers: { "Content-Type": "application/json" } }),
    ],
    [
      "INVALID_RESPONSE",
      () => {
        const d = readyDoc();
        d.release.assets.pop();
        return json(d);
      },
    ],
    [
      "INVALID_RESPONSE",
      () =>
        new Response("x".repeat(129 * 1024), { headers: { "Content-Type": "application/json" } }),
    ],
  ];
  for (const [code, step] of cases) {
    const fetcher = sequence(step);
    const result = await loadUpdateDocument("stable", fetcher);
    assert.equal(result.status, "unavailable");
    assert.equal(result.error.code, code);
    assert.equal(fetcher.calls.length, 1, code);
  }
});

test("an API-declared unavailable status keeps SYNC_UNAVAILABLE", async () => {
  const result = await loadUpdateDocument("stable", async () =>
    json({ schemaVersion: 1, channel: "stable", status: "unavailable" }),
  );
  assert.deepEqual(result, unavailable("stable"));
});

test("a caller abort is neither retried nor served from the stale cache", async () => {
  const controller = new AbortController();
  controller.abort();
  let calls = 0;
  const aborted = await loadUpdateDocument(
    "stable",
    async (url, init) => {
      calls++;
      init.signal.throwIfAborted();
      return json(readyDoc());
    },
    controller.signal,
  );
  assert.equal(aborted.error.code, "ABORTED");
  assert.equal(calls, 1);
  const load = createResilientLoader({ load: async () => aborted });
  assert.equal((await load("stable")).status, "unavailable");
});

test("resilient loader serves the last verified release while the feed is failing", async () => {
  let clock = 0;
  const results = [];
  const ready = validated("1.2.3");
  const load = createResilientLoader({
    load: async () => results.shift(),
    now: () => clock,
    maxStaleMs: 1000,
  });
  results.push(ready);
  assert.equal(await load("stable"), ready);
  clock = 500;
  results.push(unavailable("stable", "TIMEOUT"));
  assert.equal(await load("stable"), ready);
  clock = 2000;
  results.push(unavailable("stable", "TIMEOUT"));
  assert.equal((await load("stable")).status, "unavailable");
});

test("data that fails validation fails closed and discards the remembered release", async () => {
  const results = [];
  const ready = validated("1.2.3");
  const load = createResilientLoader({ load: async () => results.shift() });
  results.push(ready);
  await load("stable");
  results.push(unavailable("stable", "INVALID_RESPONSE"));
  assert.equal((await load("stable")).error.code, "INVALID_RESPONSE");
  results.push(unavailable("stable", "TIMEOUT"));
  assert.equal((await load("stable")).status, "unavailable");
});

test("stale fallback is per channel and cleared when a channel stops publishing", async () => {
  const results = [];
  const load = createResilientLoader({ load: async () => results.shift() });
  assert.equal(
    (results.push(unavailable("beta", "NETWORK")), await load("beta")).status,
    "unavailable",
  );
  const ready = validated("1.2.3");
  results.push(ready);
  await load("stable");
  results.push({
    schemaVersion: 1,
    channel: "stable",
    metadataUrl: "x",
    status: "not_published",
    updatedAt: "x",
    release: null,
  });
  assert.equal((await load("stable")).status, "not_published");
  results.push(unavailable("stable", "NETWORK"));
  assert.equal((await load("stable")).status, "unavailable");
});

function validated(version) {
  return { ...readyDoc(version), metadataUrl: "https://api.turboism.dev/v1/releases/stable.json" };
}
