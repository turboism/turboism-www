import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyReleaseChannel,
  compactReleaseHistoryForLocale,
  filterPreviousReleases,
  GITHUB_REPO_URL,
  loadReleaseHistory,
  parseGitHubReleaseHistoryItem,
  parseGitHubReleasesHistory,
  projectDownloadReleaseHistory,
} from "../../src/lib/releases/history.mjs";
import { selectReleaseNotes } from "../../src/lib/releases/release-details.mjs";

test.beforeEach((t) => {
  t.mock.method(console, "warn", () => {});
});

function makeGitHubRelease({
  tag = "v0.70.16",
  name = "Turboism 0.70.16",
  draft = false,
  prerelease = false,
  published_at = "2026-10-01T12:00:00Z",
  body = "### Highlights\n\n- Improved timeline export",
  assets,
} = {}) {
  const version = tag.startsWith("v") ? tag.slice(1) : tag;
  const root = `${GITHUB_REPO_URL}/releases/download/${tag}/`;
  const defaultAssets = [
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
    {
      name: `turboism-${version}.zip`,
      size: 23100000,
      browser_download_url: `${root}turboism-${version}.zip`,
    },
    {
      name: `turboism-${version}.zip.sha256`,
      size: 92,
      browser_download_url: `${root}turboism-${version}.zip.sha256`,
    },
  ];
  return {
    tag_name: tag,
    name,
    draft,
    prerelease,
    published_at,
    body,
    assets: assets ?? defaultAssets,
  };
}

test("classifies non-draft tags into stable, beta, and nightly and excludes drafts or invalid tags", () => {
  assert.equal(
    classifyReleaseChannel({ tag_name: "v0.70.16", draft: false, prerelease: false }),
    "stable",
  );
  assert.equal(
    classifyReleaseChannel({ tag_name: "v0.71.0-beta.2", draft: false, prerelease: true }),
    "beta",
  );
  assert.equal(
    classifyReleaseChannel({
      tag_name: "v0.71.0-nightly.20261001",
      draft: false,
      prerelease: true,
    }),
    "nightly",
  );
  assert.equal(
    classifyReleaseChannel({ tag_name: "v0.70.15", draft: true, prerelease: false }),
    null,
  );
  assert.equal(
    classifyReleaseChannel({ tag_name: "not-a-semver", draft: false, prerelease: false }),
    null,
  );
  assert.equal(
    classifyReleaseChannel({ tag_name: "v0.70.16-beta.01", draft: false, prerelease: true }),
    null,
  );
});

test("parses embedded localized notes, build metadata, compatibility, and canonical asset links", () => {
  const rev = "a".repeat(40);
  const compat = {
    cubismEditor: {
      versions: ["5.2.03", "5.3.04"],
      ranges: [{ from: "5.2.03", to: "5.3.04" }],
    },
    platforms: ["windows-x64"],
    matrixUrl: "https://turboism.dev/docs/use/compatibility",
  };
  const body = [
    "Fallback body text",
    `<!-- turboism-notes-v1 ${JSON.stringify({
      sourceRevision: rev,
      locales: {
        en: "### English notes\n- Added archive",
        zh: "### 中文说明\n- 新增历史版本",
        ja: "### 日本語\n- 履歴を追加",
      },
    })} -->`,
    `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 10512, sourceRevision: rev })} -->`,
    `<!-- turboism-compatibility-v1 ${JSON.stringify(compat)} -->`,
  ].join("\n");

  const item = parseGitHubReleaseHistoryItem(makeGitHubRelease({ tag: "v0.70.16", body }));
  assert.ok(item);
  assert.equal(item.version, "0.70.16");
  assert.equal(item.channel, "stable");
  assert.equal(item.buildNumber, 10512);
  assert.equal(item.sourceRevision, rev);
  assert.deepEqual(item.compatibility, compat);
  assert.equal(item.githubReleaseUrl, `${GITHUB_REPO_URL}/releases/tag/v0.70.16`);
  assert.equal(
    item.installer?.url,
    `${GITHUB_REPO_URL}/releases/download/v0.70.16/TurboismInstaller-0.70.16.exe`,
  );
  assert.equal(
    item.installer?.checksumUrl,
    `${GITHUB_REPO_URL}/releases/download/v0.70.16/TurboismInstaller-0.70.16.exe.sha256`,
  );
  assert.equal(
    item.portable?.url,
    `${GITHUB_REPO_URL}/releases/download/v0.70.16/turboism-0.70.16.zip`,
  );

  assert.equal(selectReleaseNotes(item, "zh").text, "### 中文说明\n- 新增历史版本");
  assert.equal(selectReleaseNotes(item, "zh").fallback, false);
  // Missing Korean notes fall back to English
  assert.equal(selectReleaseNotes(item, "ko").language, "en");
  assert.equal(selectReleaseNotes(item, "ko").fallback, true);
  assert.equal(selectReleaseNotes(item, "ko").text, "### English notes\n- Added archive");
});

test("omits missing or non-canonical asset URLs without inventing download links", () => {
  const raw = makeGitHubRelease({
    tag: "v0.65.0",
    assets: [
      {
        name: "TurboismInstaller-0.65.0.exe",
        size: 123456,
        browser_download_url: "https://evil.example.com/TurboismInstaller-0.65.0.exe",
      },
      {
        name: "turboism-0.65.0-legacy.zip",
        size: 123456,
        browser_download_url: `${GITHUB_REPO_URL}/releases/download/v0.65.0/turboism-0.65.0-legacy.zip`,
      },
    ],
  });
  const item = parseGitHubReleaseHistoryItem(raw);
  assert.ok(item);
  assert.equal(item.installer, null);
  assert.equal(item.portable, null);
  assert.equal(item.githubReleaseUrl, `${GITHUB_REPO_URL}/releases/tag/v0.65.0`);
});

test("filters previous releases by channel, excludes drafts and current latest version, and sorts newest first", () => {
  const releases = parseGitHubReleasesHistory([
    makeGitHubRelease({ tag: "v0.70.14", published_at: "2026-09-10T00:00:00Z" }),
    makeGitHubRelease({ tag: "v0.70.16", published_at: "2026-10-01T00:00:00Z" }),
    makeGitHubRelease({ tag: "v0.70.15", published_at: "2026-09-20T00:00:00Z" }),
    makeGitHubRelease({ tag: "v0.70.13", draft: true, published_at: "2026-09-01T00:00:00Z" }),
    makeGitHubRelease({
      tag: "v0.71.0-beta.2",
      prerelease: true,
      published_at: "2026-10-02T00:00:00Z",
    }),
    makeGitHubRelease({
      tag: "v0.71.0-beta.1",
      prerelease: true,
      published_at: "2026-09-25T00:00:00Z",
    }),
    makeGitHubRelease({
      tag: "v0.71.0-nightly.20261002",
      prerelease: true,
      published_at: "2026-10-03T00:00:00Z",
    }),
  ]);

  assert.deepEqual(
    releases.map((r) => r.version),
    ["0.71.0-nightly.20261002", "0.71.0-beta.2", "0.70.16", "0.71.0-beta.1", "0.70.15", "0.70.14"],
  );

  const prevStable = filterPreviousReleases(releases, "stable", "0.70.16");
  assert.deepEqual(
    prevStable.map((r) => r.version),
    ["0.70.15", "0.70.14"],
  );

  const prevBeta = filterPreviousReleases(releases, "beta", "0.71.0-beta.2");
  assert.deepEqual(
    prevBeta.map((r) => r.version),
    ["0.71.0-beta.1"],
  );
});

test("loadReleaseHistory parses valid API responses and falls back cleanly on errors, rate limits, timeouts, and oversized bodies", async () => {
  const okResult = await loadReleaseHistory({
    fetcher: async () =>
      new Response(JSON.stringify([makeGitHubRelease({ tag: "v0.70.16" })]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  });
  assert.equal(okResult.status, "ready");
  assert.equal(okResult.releases.length, 1);
  assert.equal(okResult.releases[0].version, "0.70.16");

  const failures = [
    async () => new Response("rate limited", { status: 403 }),
    async () => new Response("too many requests", { status: 429 }),
    async () => new Response("server error", { status: 500 }),
    async () => new Response("{not json", { status: 200 }),
    async () => new Response(JSON.stringify({ message: "not an array" }), { status: 200 }),
    async () => {
      throw Object.assign(new Error("timed out"), { name: "TimeoutError" });
    },
    async () => {
      throw new TypeError("network down");
    },
  ];

  for (const fetcher of failures) {
    const res = await loadReleaseHistory({ fetcher });
    assert.equal(res.status, "unavailable");
    assert.deepEqual(res.releases, []);
  }

  const oversized = await loadReleaseHistory({
    maxBytes: 64,
    fetcher: async () =>
      new Response(JSON.stringify([makeGitHubRelease({ tag: "v0.70.16" })]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  });
  assert.equal(oversized.status, "unavailable");
  assert.deepEqual(oversized.releases, []);
});

test("deduplicates notes when notesByLanguage.en is present and compacts history per request locale", () => {
  const rev = "b".repeat(40);
  const localizedBody = [
    "Raw body fallback",
    `<!-- turboism-notes-v1 ${JSON.stringify({
      sourceRevision: rev,
      locales: {
        en: "### English notes\n- Added pagination",
        zh: "### 中文说明\n- 新增分页",
        ja: "### 日本語\n- ページネーションを追加",
      },
    })} -->`,
  ].join("\n");

  const localizedItem = parseGitHubReleaseHistoryItem(
    makeGitHubRelease({ tag: "v0.71.0", body: localizedBody }),
  );
  assert.ok(localizedItem);
  assert.equal(localizedItem.notes, "", "notes must not duplicate notesByLanguage.en");
  assert.equal(localizedItem.notesByLanguage?.en, "### English notes\n- Added pagination");
  assert.deepEqual(selectReleaseNotes(localizedItem, "en"), {
    text: "### English notes\n- Added pagination",
    language: "en",
    fallback: false,
  });

  const plainItem = parseGitHubReleaseHistoryItem(
    makeGitHubRelease({ tag: "v0.70.15", body: "### Plain release\n- No localized block" }),
  );
  assert.ok(plainItem);
  assert.equal(plainItem.notes, "### Plain release\n- No localized block");
  assert.equal(plainItem.notesByLanguage, undefined);

  const history = {
    status: "ready",
    releases: [localizedItem, plainItem],
    fetchedAt: "2026-10-01T12:00:00Z",
  };

  // English request strips notesByLanguage completely and keeps English text in notes
  const enHistory = compactReleaseHistoryForLocale(history, "en");
  assert.equal(enHistory.releases[0].notesByLanguage, undefined);
  assert.equal(enHistory.releases[0].notes, "### English notes\n- Added pagination");
  assert.deepEqual(selectReleaseNotes(enHistory.releases[0], "en"), {
    text: "### English notes\n- Added pagination",
    language: "en",
    fallback: false,
  });

  // Chinese request keeps only zh for translated release and English fallback for plain release
  const zhHistory = compactReleaseHistoryForLocale(history, "zh");
  assert.deepEqual(Object.keys(zhHistory.releases[0].notesByLanguage ?? {}), ["zh"]);
  assert.equal(zhHistory.releases[0].notes, "");
  assert.deepEqual(selectReleaseNotes(zhHistory.releases[0], "zh"), {
    text: "### 中文说明\n- 新增分页",
    language: "zh",
    fallback: false,
  });
  assert.equal(zhHistory.releases[1].notesByLanguage, undefined);
  assert.deepEqual(selectReleaseNotes(zhHistory.releases[1], "zh"), {
    text: "### Plain release\n- No localized block",
    language: "en",
    fallback: true,
  });

  // Korean request (missing translation) preserves English fallback text and fallback=true without other locales
  const koHistory = compactReleaseHistoryForLocale(history, "ko");
  assert.equal(koHistory.releases[0].notesByLanguage, undefined);
  assert.equal(koHistory.releases[0].notes, "### English notes\n- Added pagination");
  assert.deepEqual(selectReleaseNotes(koHistory.releases[0], "ko"), {
    text: "### English notes\n- Added pagination",
    language: "en",
    fallback: true,
  });

  // Unavailable history is returned unchanged
  const unavailable = { status: "unavailable", releases: [], fetchedAt: "2026-10-01T12:00:00Z" };
  assert.strictEqual(compactReleaseHistoryForLocale(unavailable, "zh"), unavailable);
});

test("loadReleaseHistory sends Bearer Authorization and API version headers when GITHUB_TOKEN is configured", async () => {
  const seenHeaders = [];
  const makeFetcher = () => async (_url, init) => {
    seenHeaders.push(init?.headers ?? {});
    return new Response(JSON.stringify([makeGitHubRelease({ tag: "v0.70.16" })]), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // Explicit githubToken option (with whitespace trimmed)
  const explicit = await loadReleaseHistory({
    fetcher: makeFetcher(),
    githubToken: "  ghp_explicit_token  ",
  });
  assert.equal(explicit.status, "ready");
  assert.equal(seenHeaders[0].Authorization, "Bearer ghp_explicit_token");
  assert.equal(seenHeaders[0]["X-GitHub-Api-Version"], "2022-11-28");

  // Default fallback to process.env.GITHUB_TOKEN
  const previousToken = process.env.GITHUB_TOKEN;
  try {
    process.env.GITHUB_TOKEN = "ghp_env_token";
    await loadReleaseHistory({ fetcher: makeFetcher() });
    assert.equal(seenHeaders[1].Authorization, "Bearer ghp_env_token");
    assert.equal(seenHeaders[1]["X-GitHub-Api-Version"], "2022-11-28");

    // Explicit empty string overrides env and sends no Authorization header
    await loadReleaseHistory({ fetcher: makeFetcher(), githubToken: "   " });
    assert.equal(seenHeaders[2].Authorization, undefined);
    assert.equal("Authorization" in seenHeaders[2], false);
    assert.equal(seenHeaders[2]["X-GitHub-Api-Version"], "2022-11-28");

    // Unset env sends no Authorization header
    delete process.env.GITHUB_TOKEN;
    await loadReleaseHistory({ fetcher: makeFetcher() });
    assert.equal(seenHeaders[3].Authorization, undefined);
    assert.equal("Authorization" in seenHeaders[3], false);
    assert.equal(seenHeaders[3]["X-GitHub-Api-Version"], "2022-11-28");
  } finally {
    if (previousToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = previousToken;
    }
  }
});

test("projectDownloadReleaseHistory keeps up to 11 stable and 11 beta entries without notes or compatibility", () => {
  const rev = "d".repeat(40);
  const compat = {
    cubismEditor: {
      versions: ["5.2.03"],
      ranges: [{ from: "5.2.03", to: "5.3.04" }],
    },
    platforms: ["windows-x64"],
    matrixUrl: "https://turboism.dev/docs/use/compatibility",
  };
  const raw = [];
  for (let i = 0; i < 15; i += 1) {
    const body = [
      `<!-- turboism-notes-v1 ${JSON.stringify({
        sourceRevision: rev,
        locales: { en: `Notes ${i}`, zh: `说明 ${i}` },
      })} -->`,
      `<!-- turboism-compatibility-v1 ${JSON.stringify(compat)} -->`,
    ].join("\n");
    raw.push(
      makeGitHubRelease({
        tag: `v0.70.${i}`,
        prerelease: false,
        published_at: new Date(Date.UTC(2026, 9, 1) + i * 3600_000).toISOString(),
        body,
      }),
      makeGitHubRelease({
        tag: `v0.71.0-beta.${i + 1}`,
        prerelease: true,
        published_at: new Date(Date.UTC(2026, 9, 1) + i * 3600_000 + 1000).toISOString(),
        body,
      }),
      makeGitHubRelease({
        tag: `v0.72.0-nightly.202610${String(i + 1).padStart(2, "0")}`,
        prerelease: true,
        published_at: new Date(Date.UTC(2026, 9, 1) + i * 3600_000 + 2000).toISOString(),
        body,
      }),
    );
  }

  const fullHistory = {
    status: "ready",
    releases: parseGitHubReleasesHistory(raw),
    fetchedAt: "2026-10-02T00:00:00Z",
  };
  const projected = projectDownloadReleaseHistory(fullHistory);
  assert.equal(projected.status, "ready");
  assert.equal(projected.fetchedAt, fullHistory.fetchedAt);

  const stable = projected.releases.filter((r) => r.channel === "stable");
  const beta = projected.releases.filter((r) => r.channel === "beta");
  const nightly = projected.releases.filter((r) => r.channel === "nightly");
  assert.equal(stable.length, 11);
  assert.equal(beta.length, 11);
  assert.equal(nightly.length, 0);
  assert.equal(stable[0].version, "0.70.14");
  assert.equal(beta[0].version, "0.71.0-beta.15");

  for (const item of projected.releases) {
    assert.equal(item.notes, "");
    assert.equal(item.compatibility, null);
    assert.equal("notesByLanguage" in item, false);
    assert.ok(item.installer);
    assert.ok(item.portable);
  }

  const unavailable = { status: "unavailable", releases: [], fetchedAt: "2026-10-02T00:00:00Z" };
  assert.strictEqual(projectDownloadReleaseHistory(unavailable), unavailable);
});
