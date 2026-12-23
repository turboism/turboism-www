import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { SESSION_COOKIE_NAME } from "../../src/lib/auth/owner-session.mjs";
import {
  CUMULATIVE_CACHE_REVALIDATE_SECONDS,
  handleCumulativeDownloadsRequest,
} from "../../src/lib/releases/cumulative-api.mjs";

const SECRET = "cumulative-api-test-secret";
const NOW_MS = Date.UTC(2026, 8, 12, 0, 0, 0);
const NOW_SECONDS = Math.floor(NOW_MS / 1000);

function seal(payload, secret = SECRET) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(`v1.${encoded}`, "utf8")
    .digest("base64url");
  return `v1.${encoded}.${signature}`;
}

function session(overrides = {}) {
  return {
    githubId: 30723848,
    login: "RainTrap341",
    name: "",
    avatarUrl: "",
    issuedAt: NOW_SECONDS - 60,
    expiresAt: NOW_SECONDS + 3600,
    ...overrides,
  };
}

const env = (extra = {}) => ({
  AUTH_SESSION_SECRET: SECRET,
  DOWNLOAD_COUNTS_OWNER_LOGIN: "RainTrap341",
  ...extra,
});

function makeRequest(cookieHeader) {
  const headers = new Headers();
  if (cookieHeader != null) headers.set("cookie", cookieHeader);
  return new Request("https://turboism.dev/api/downloads/cumulative", { headers });
}

test("unauthenticated, tampered, expired, or non-owner requests fail closed with 404 and zero upstream calls", async () => {
  let upstreamCalls = 0;
  const getCumulativeCount = async () => {
    upstreamCalls++;
    return 9999;
  };

  const invalidCookies = [
    null,
    "",
    `${SESSION_COOKIE_NAME}=not-a-valid-token`,
    `${SESSION_COOKIE_NAME}=${seal(session(), "wrong-secret")}`,
    `${SESSION_COOKIE_NAME}=${seal(session({ expiresAt: NOW_SECONDS - 1 }))}`,
    `${SESSION_COOKIE_NAME}=${seal(session({ login: "some-visitor" }))}`,
  ];

  for (const cookieHeader of invalidCookies) {
    const response = await handleCumulativeDownloadsRequest(makeRequest(cookieHeader), {
      getCumulativeCount,
      env: env(),
      nowMs: NOW_MS,
    });
    assert.equal(response.status, 404);
    const cacheControl = response.headers.get("cache-control") ?? "";
    assert.match(cacheControl, /private/i);
    assert.match(cacheControl, /no-store/i);
    assert.doesNotMatch(cacheControl, /public/i);
    assert.equal(await response.text(), "");
  }

  assert.equal(upstreamCalls, 0, "Unauthorized requests must trigger zero upstream calls");
});

test("owner requests return validated cumulative total as JSON with private no-store headers and reuse cached entry", async () => {
  let upstreamCalls = 0;
  let cachedValue = null;
  const getCachedCumulative = async () => {
    if (cachedValue === null) {
      upstreamCalls++;
      cachedValue = 4321;
    }
    return cachedValue;
  };

  const ownerCookie = `${SESSION_COOKIE_NAME}=${seal(session())}`;
  const first = await handleCumulativeDownloadsRequest(makeRequest(ownerCookie), {
    getCumulativeCount: getCachedCumulative,
    env: env(),
    nowMs: NOW_MS,
  });
  assert.equal(first.status, 200);
  const cacheControl = first.headers.get("cache-control") ?? "";
  assert.match(cacheControl, /private/i);
  assert.match(cacheControl, /no-store/i);
  assert.doesNotMatch(cacheControl, /public/i);
  assert.equal(first.headers.get("vary"), "Cookie");
  assert.deepEqual(await first.json(), { total: 4321 });

  const second = await handleCumulativeDownloadsRequest(makeRequest(ownerCookie), {
    getCumulativeCount: getCachedCumulative,
    env: env(),
    nowMs: NOW_MS,
  });
  assert.equal(second.status, 200);
  assert.deepEqual(await second.json(), { total: 4321 });
  assert.equal(upstreamCalls, 1, "Repeat owner requests should reuse the cached entry");
  assert.equal(CUMULATIVE_CACHE_REVALIDATE_SECONDS, 900);
});

test("upstream errors return null total with private no-store headers and never throw", async () => {
  const ownerCookie = `${SESSION_COOKIE_NAME}=${seal(session())}`;
  const response = await handleCumulativeDownloadsRequest(makeRequest(ownerCookie), {
    getCumulativeCount: async () => {
      throw new Error("Upstream GitHub rate limit");
    },
    env: env(),
    nowMs: NOW_MS,
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /private.*no-store/i);
  assert.deepEqual(await response.json(), { total: null });
});
