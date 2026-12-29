import test from "node:test";
import assert from "node:assert/strict";
import { validateDownloadCounts } from "../../src/lib/releases/download-counts.mjs";
const helpers = () => import("../../src/lib/releases/release-details.mjs");
const source = "a".repeat(40),
  hash = "b".repeat(64);
function statistics() {
  const names = ["TurboismInstaller-1.2.3.exe", "turboism-1.2.3.zip"];
  return {
    schemaVersion: 1,
    status: "ready",
    version: "1.2.3",
    tag: "v1.2.3",
    unit: "download_requests",
    total: 3,
    official: { count: 2, since: "2026-09-11T00:00:00Z", dedupWindowSeconds: 1800 },
    github: { count: 1, asOf: "2026-09-11T00:01:00Z" },
    asOf: "2026-09-11T00:01:00Z",
    assets: names.map((name, i) => ({
      name,
      key: `files/${hash}/${name}`,
      sha256: hash,
      official: 1,
      github: i,
      total: i + 1,
    })),
  };
}
test("notes follow the selected locale and missing translations are explicit", async () => {
  const { optionalReleaseNotes, selectReleaseNotes } = await helpers();
  const release = {
    notes: "Original",
    sourceRevision: source,
    ...optionalReleaseNotes({
      notes: "Original",
      sourceRevision: source,
      notesByLanguage: { en: "Changes", zh: "新增", ja: "追加" },
    }),
  };
  assert.deepEqual(selectReleaseNotes(release, "zh"), {
    text: "新增",
    language: "zh",
    fallback: false,
  });
  assert.equal(selectReleaseNotes(release, "ja").text, "追加");
  assert.deepEqual(selectReleaseNotes({ notes: "Original" }, "zh"), {
    text: "Original",
    language: "en",
    fallback: true,
  });
  assert.equal(
    optionalReleaseNotes({ sourceRevision: source, notesByLanguage: { en: "ok", zh: 42 } })
      .notesByLanguage,
    undefined,
  );
  assert.equal(
    optionalReleaseNotes({ sourceRevision: source, notesCompareUrl: "https://evil.invalid" })
      .notesCompareUrl,
    undefined,
  );
  assert.equal(
    optionalReleaseNotes({
      sourceRevision: source,
      notesCompareUrl: `https://github.com/turboism/Turboism/compare/${hash.slice(0, 40)}...${source}`,
    }).notesCompareUrl.endsWith(source),
    true,
  );
});
test("two package counts match full identities and reconcile with version totals", async () => {
  const { countForAsset } = await helpers();
  const raw = statistics(),
    data = validateDownloadCounts(raw, "1.2.3");
  assert.equal(data.assets.length, 2);
  assert.equal(
    data.assets.reduce((n, a) => n + a.total, 0),
    3,
  );
  assert.equal(countForAsset(data, raw.assets[0]).total, 1);
  assert.equal(countForAsset(data, { ...raw.assets[0], sha256: "c".repeat(64) }), null);
  for (const change of [
    (r) => r.assets[0].total++,
    (r) => (r.assets[1] = r.assets[0]),
    (r) => (r.assets[0].name = "../bad.zip"),
    (r) => (r.assets[0].official = 2),
  ]) {
    const r = statistics();
    change(r);
    assert.throws(() => validateDownloadCounts(r, "1.2.3"));
  }
  const partial = statistics();
  partial.github.count = null;
  partial.total = null;
  partial.status = "partial";
  partial.assets[1].github = null;
  partial.assets[1].total = null;
  const p = validateDownloadCounts(partial, "1.2.3");
  assert.equal(p.assets[0].total, 1);
  assert.equal(p.assets[1].total, null);
});
test("old aggregate-only responses stay readable without invented file counts", async () => {
  const { countForAsset } = await helpers();
  const r = statistics();
  delete r.assets;
  const d = validateDownloadCounts(r, "1.2.3");
  assert.equal(d.total, 3);
  assert.equal(countForAsset(d, {}), null);
});
test("compatibility summary formats single ranges, multiple ranges and null fallback across all four locales", async () => {
  const { DEFAULT_COMPATIBILITY_URL, formatCompatibilityLine, selectReleaseCompatibility } =
    await helpers();
  const single = {
    cubismEditor: { versions: ["5.0.00", "5.3.04"], ranges: [{ from: "5.0.00", to: "5.3.04" }] },
    platforms: ["windows-x64"],
    matrixUrl: DEFAULT_COMPATIBILITY_URL,
  };
  assert.equal(
    formatCompatibilityLine(single, "en"),
    "Supports Cubism Editor 5.0.00–5.3.04 · Windows x64",
  );
  assert.equal(
    formatCompatibilityLine(single, "zh"),
    "支持 Cubism Editor 5.0.00–5.3.04 · Windows x64",
  );
  assert.equal(
    formatCompatibilityLine(single, "ja"),
    "Cubism Editor 5.0.00–5.3.04 対応 · Windows x64",
  );
  assert.equal(
    formatCompatibilityLine(single, "ko"),
    "Cubism Editor 5.0.00–5.3.04 지원 · Windows x64",
  );
  const multi = {
    cubismEditor: {
      versions: ["5.2.03", "5.3.02", "5.3.03"],
      ranges: [
        { from: "5.2.03", to: "5.2.03" },
        { from: "5.3.02", to: "5.3.03" },
      ],
    },
    platforms: ["windows-x64"],
    matrixUrl: DEFAULT_COMPATIBILITY_URL,
  };
  assert.equal(
    formatCompatibilityLine(multi, "en"),
    "Supports Cubism Editor 5.2.03, 5.3.02–5.3.03 · Windows x64",
  );
  assert.equal(
    formatCompatibilityLine(multi, "zh"),
    "支持 Cubism Editor 5.2.03、5.3.02–5.3.03 · Windows x64",
  );
  assert.equal(
    formatCompatibilityLine(multi, "ja"),
    "Cubism Editor 5.2.03、5.3.02–5.3.03 対応 · Windows x64",
  );
  assert.equal(
    formatCompatibilityLine(multi, "ko"),
    "Cubism Editor 5.2.03, 5.3.02–5.3.03 지원 · Windows x64",
  );
  assert.deepEqual(selectReleaseCompatibility({ compatibility: single }, "zh"), {
    summary: "支持 Cubism Editor 5.0.00–5.3.04 · Windows x64",
    matrixUrl: "/docs/zh/use/compatibility",
    hasDetails: true,
  });
  assert.deepEqual(selectReleaseCompatibility({ compatibility: null }, "zh"), {
    summary: null,
    matrixUrl: "/docs/zh/use/compatibility",
    hasDetails: false,
  });
});

test("compatibility URL localizes fallback and DEFAULT_COMPATIBILITY_URL across supported languages and channels, defaults unknown locales to en, and preserves explicit custom matrixUrl", async () => {
  const { DEFAULT_COMPATIBILITY_URL, defaultCompatibilityUrl, selectReleaseCompatibility } =
    await helpers();
  const withDefaultUrl = {
    cubismEditor: { versions: ["5.3.05"], ranges: [{ from: "5.3.05", to: "5.3.05" }] },
    platforms: ["windows-x64"],
    matrixUrl: DEFAULT_COMPATIBILITY_URL,
  };
  for (const locale of ["en", "zh", "ja", "ko"]) {
    assert.equal(defaultCompatibilityUrl(locale), `/docs/${locale}/use/compatibility`);
    assert.equal(defaultCompatibilityUrl(locale, "stable"), `/docs/${locale}/use/compatibility`);
    assert.equal(defaultCompatibilityUrl(locale, "beta"), `/docs/${locale}/beta/use/compatibility`);
    assert.deepEqual(selectReleaseCompatibility({ compatibility: null }, locale), {
      summary: null,
      matrixUrl: `/docs/${locale}/use/compatibility`,
      hasDetails: false,
    });
    assert.deepEqual(selectReleaseCompatibility({ compatibility: null, channel: "beta" }, locale), {
      summary: null,
      matrixUrl: `/docs/${locale}/beta/use/compatibility`,
      hasDetails: false,
    });
    assert.deepEqual(selectReleaseCompatibility(null, locale, "beta"), {
      summary: null,
      matrixUrl: `/docs/${locale}/beta/use/compatibility`,
      hasDetails: false,
    });
    assert.equal(
      selectReleaseCompatibility({ compatibility: withDefaultUrl }, locale).matrixUrl,
      `/docs/${locale}/use/compatibility`,
    );
    assert.equal(
      selectReleaseCompatibility({ compatibility: withDefaultUrl, channel: "beta" }, locale)
        .matrixUrl,
      `/docs/${locale}/beta/use/compatibility`,
    );
    assert.equal(
      selectReleaseCompatibility(
        {
          compatibility: {
            ...withDefaultUrl,
            matrixUrl: "/docs/use/compatibility/",
          },
        },
        locale,
        "beta",
      ).matrixUrl,
      `/docs/${locale}/beta/use/compatibility`,
    );
  }
  assert.equal(defaultCompatibilityUrl("fr"), "/docs/en/use/compatibility");
  assert.equal(defaultCompatibilityUrl("fr", "beta"), "/docs/en/beta/use/compatibility");
  assert.equal(defaultCompatibilityUrl(undefined), "/docs/en/use/compatibility");
  assert.equal(defaultCompatibilityUrl(undefined, "beta"), "/docs/en/beta/use/compatibility");
  assert.equal(
    selectReleaseCompatibility({ compatibility: null }, "fr").matrixUrl,
    "/docs/en/use/compatibility",
  );
  assert.equal(
    selectReleaseCompatibility({ compatibility: null, channel: "beta" }, "fr").matrixUrl,
    "/docs/en/beta/use/compatibility",
  );
  assert.equal(
    selectReleaseCompatibility(null, "fr", "beta").matrixUrl,
    "/docs/en/beta/use/compatibility",
  );
  const customUrl = "https://turboism.dev/docs/ja/use/compatibility#custom";
  assert.equal(
    selectReleaseCompatibility(
      {
        compatibility: {
          cubismEditor: { versions: ["5.3.05"], ranges: [{ from: "5.3.05", to: "5.3.05" }] },
          platforms: ["windows-x64"],
          matrixUrl: customUrl,
        },
      },
      "zh",
    ).matrixUrl,
    customUrl,
  );
  assert.equal(
    selectReleaseCompatibility(
      {
        channel: "beta",
        compatibility: {
          cubismEditor: { versions: ["5.3.05"], ranges: [{ from: "5.3.05", to: "5.3.05" }] },
          platforms: ["windows-x64"],
          matrixUrl: customUrl,
        },
      },
      "zh",
      "beta",
    ).matrixUrl,
    customUrl,
  );
});
