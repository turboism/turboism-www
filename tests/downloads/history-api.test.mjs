import test from "node:test";
import assert from "node:assert/strict";
import {
  DOWNLOAD_HISTORY_READY_CACHE_CONTROL,
  DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL,
  handleDownloadHistoryRequest,
} from "../../src/lib/releases/history-api.mjs";
import { GITHUB_REPO_URL, parseGitHubReleasesHistory } from "../../src/lib/releases/history.mjs";

function makeRawRelease(tag, prerelease, publishedAt) {
  const version = tag.slice(1);
  const root = `${GITHUB_REPO_URL}/releases/download/${tag}/`;
  return {
    tag_name: tag,
    name: `Turboism ${version}`,
    draft: false,
    prerelease,
    published_at: publishedAt,
    body: `### Notes for ${version}`,
    assets: [
      {
        name: `TurboismInstaller-${version}.exe`,
        size: 24500000,
        browser_download_url: `${root}TurboismInstaller-${version}.exe`,
      },
      {
        name: `TurboismInstaller-${version}.exe.sha256`,
        size: 98,
        browser_download_url: `${root}TurboismInstaller-${version}.exe.sha256`,
      },
    ],
  };
}

test("handleDownloadHistoryRequest returns compact projected ready history with public cache headers", async () => {
  const raw = [];
  for (let i = 0; i < 14; i += 1) {
    raw.push(
      makeRawRelease(
        `v0.70.${i}`,
        false,
        new Date(Date.UTC(2026, 9, 1) + i * 3600_000).toISOString(),
      ),
      makeRawRelease(
        `v0.71.0-beta.${i + 1}`,
        true,
        new Date(Date.UTC(2026, 9, 1) + i * 3600_000 + 1000).toISOString(),
      ),
      makeRawRelease(
        `v0.72.0-nightly.202610${String(i + 1).padStart(2, "0")}`,
        true,
        new Date(Date.UTC(2026, 9, 1) + i * 3600_000 + 2000).toISOString(),
      ),
    );
  }

  const fullHistory = {
    status: "ready",
    releases: parseGitHubReleasesHistory(raw),
    fetchedAt: "2026-10-02T00:00:00.000Z",
  };

  const response = await handleDownloadHistoryRequest({
    getReleaseHistory: async () => fullHistory,
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), DOWNLOAD_HISTORY_READY_CACHE_CONTROL);
  assert.match(response.headers.get("cache-control") ?? "", /s-maxage=300/);
  assert.match(response.headers.get("cache-control") ?? "", /stale-while-revalidate=60/);

  const body = await response.json();
  assert.equal(body.status, "ready");
  assert.equal(body.fetchedAt, fullHistory.fetchedAt);
  assert.equal(body.releases.filter((r) => r.channel === "stable").length, 11);
  assert.equal(body.releases.filter((r) => r.channel === "beta").length, 11);
  assert.equal(body.releases.filter((r) => r.channel === "nightly").length, 0);
  for (const item of body.releases) {
    assert.equal(item.notes, "");
    assert.equal(item.compatibility, null);
    assert.equal("notesByLanguage" in item, false);
  }
});

test("handleDownloadHistoryRequest returns unavailable with no-store when upstream is unavailable or throws", async () => {
  const unavailableResponse = await handleDownloadHistoryRequest({
    getReleaseHistory: async () => ({
      status: "unavailable",
      releases: [],
      fetchedAt: "2026-10-02T01:00:00.000Z",
    }),
  });
  assert.equal(unavailableResponse.status, 200);
  assert.equal(
    unavailableResponse.headers.get("cache-control"),
    DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL,
  );
  assert.deepEqual(await unavailableResponse.json(), {
    status: "unavailable",
    releases: [],
    fetchedAt: "2026-10-02T01:00:00.000Z",
  });

  const thrownResponse = await handleDownloadHistoryRequest({
    getReleaseHistory: async () => {
      throw new Error("Upstream timeout");
    },
  });
  assert.equal(thrownResponse.status, 200);
  assert.equal(
    thrownResponse.headers.get("cache-control"),
    DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL,
  );
  const thrownBody = await thrownResponse.json();
  assert.equal(thrownBody.status, "unavailable");
  assert.deepEqual(thrownBody.releases, []);
  assert.equal(typeof thrownBody.fetchedAt, "string");
  assert.ok(thrownBody.fetchedAt.length > 0);
});
