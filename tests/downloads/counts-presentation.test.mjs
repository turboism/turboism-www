import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../../src/components/download-counts.tsx", import.meta.url),
  "utf8",
);

test("download hover copy omits counting-policy explanations in every locale", () => {
  assert.doesNotMatch(source, /\b(?:note|history|policy)\s*:/);
  assert.doesNotMatch(source, /\btext\.(?:note|history|policy)\b/);
});

test("download details retain source totals, real collection time and unavailable states", () => {
  assert.match(source, /data-count-official/);
  assert.match(source, /data-count-github/);
  assert.match(source, /<time dateTime=\{counts\.official\.since\}/);
  assert.match(source, /text\.since/);
  assert.match(source, /text\.unknown/);
  assert.match(source, /text\.partial/);
  const hook = readFileSync(
    new URL("../../src/components/use-download-counts.ts", import.meta.url),
    "utf8",
  );
  assert.match(hook, /loadDownloadCounts\(version,fetch,controller\.signal\)/);
  assert.doesNotMatch(source, /loadDownloadCounts\(/);
});

test("hero title count renders the cumulative total only for the owner", () => {
  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(
    page,
    /<h1>\{renderHeroTitle\(text\.title,\s*showDownloadCounts\?cumulative:null\)\}<\/h1>/,
  );
});

test("version statistics render only when the owner session is verified", () => {
  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(page, /\{showDownloadCounts && <DownloadCount /);
  assert.match(page, /useDownloadCounts\(showDownloadCounts\?release\?\.version\?\?null:null\)/);
  const route = readFileSync(new URL("../../src/app/download/page.tsx", import.meta.url), "utf8");
  assert.match(route, /hasOwnerAccess\(\{cookieHeader:/);
  assert.match(route, /initialCumulative=\{null\}/);
  assert.match(route, /showDownloadCounts=\{showDownloadCounts\}/);
  assert.doesNotMatch(route, /loadCumulativeDownloadCount|getCachedCumulative/);
});

test("download page client fetches cumulative counts from the owner API with AbortController cleanup", () => {
  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(page, /loadCumulativeDownloadCount/);
  assert.match(page, /fetch\(['"]\/api\/downloads\/cumulative['"]/);
  assert.match(page, /new AbortController\(\)/);
  assert.match(page, /signal:\s*controller\.signal/);
  assert.match(page, /controller\.abort\(\)/);

  const apiRoute = readFileSync(
    new URL("../../src/app/api/downloads/cumulative/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(apiRoute, /export const dynamic\s*=\s*['"]force-dynamic['"]/);
  assert.match(apiRoute, /hasOwnerAccess/);
  assert.match(apiRoute, /unstable_cache/);
  assert.match(apiRoute, /revalidate:\s*(?:900|CUMULATIVE_CACHE_REVALIDATE_SECONDS)/);
  assert.match(apiRoute, /process\.env\.GITHUB_TOKEN/);
});
