import test from "node:test";
import assert from "node:assert/strict";
import { validateCompatibility, validateUpdateDocument } from "./client.mjs";

function ready(compatibility = undefined) {
  const version = "1.2.3",
    tag = "v" + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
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
      ...(compatibility !== undefined ? { compatibility } : {}),
      assets: names.map((name, i) => ({
        ...asset(name),
        kind: ["windows-installer", "full"][i],
        sources: [{ id: "github", url: root + name }],
        checksum: asset(name + ".sha256"),
      })),
    },
  };
}

const validRangeCompatibility = {
  cubismEditor: {
    versions: [
      "5.0.00",
      "5.0.01",
      "5.0.02",
      "5.0.03",
      "5.0.04",
      "5.0.05",
      "5.0.06",
      "5.1.00",
      "5.1.01",
      "5.1.02",
      "5.1.03",
      "5.2.00",
      "5.2.01",
      "5.2.02",
      "5.2.03",
      "5.3.00",
      "5.3.01",
      "5.3.02",
      "5.3.03",
      "5.3.04",
    ],
    ranges: [{ from: "5.0.00", to: "5.3.04" }],
  },
  platforms: ["windows-x64"],
  matrixUrl: "https://turboism.dev/docs/use/compatibility",
};

const validMultiRangeCompatibility = {
  cubismEditor: {
    versions: ["5.2.03", "5.3.02", "5.3.03"],
    ranges: [
      { from: "5.2.03", to: "5.2.03" },
      { from: "5.3.02", to: "5.3.03" },
    ],
  },
  platforms: ["windows-x64"],
  matrixUrl: "https://turboism.dev/docs/use/compatibility",
};

test("validates populated compatibility metadata for single and multiple ranges", () => {
  const full = validateUpdateDocument(ready(validRangeCompatibility), "stable");
  assert.deepEqual(full.release.compatibility, validRangeCompatibility);
  const multi = validateUpdateDocument(ready(validMultiRangeCompatibility), "stable");
  assert.deepEqual(multi.release.compatibility, validMultiRangeCompatibility);
});

test("missing or null compatibility normalizes to null", () => {
  assert.equal(validateUpdateDocument(ready(), "stable").release.compatibility, null);
  assert.equal(validateUpdateDocument(ready(null), "stable").release.compatibility, null);
});

test("rejects malformed compatibility values safely without breaking verified downloads", () => {
  const malformed = [
    "not-an-object",
    [],
    { ...validRangeCompatibility, schemaVersion: 2 },
    { ...validRangeCompatibility, matrixUrl: "http://turboism.dev/docs/use/compatibility" },
    { ...validRangeCompatibility, matrixUrl: "https://evil.example/docs/use/compatibility" },
    {
      ...validRangeCompatibility,
      matrixUrl: "https://turboism.dev.evil.example/docs/use/compatibility",
    },
    {
      ...validRangeCompatibility,
      matrixUrl: "https://user:pass@turboism.dev/docs/use/compatibility",
    },
    { ...validRangeCompatibility, matrixUrl: "https://turboism.dev/docs/use/compatibility?x=1" },
    { ...validRangeCompatibility, platforms: [] },
    { ...validRangeCompatibility, platforms: ["Windows x64"] },
    { ...validRangeCompatibility, platforms: ["windows-x64", "windows-x64"] },
    {
      ...validRangeCompatibility,
      cubismEditor: { versions: [], ranges: [{ from: "5.0.00", to: "5.3.04" }] },
    },
    {
      ...validRangeCompatibility,
      cubismEditor: { versions: ["4.2.00"], ranges: [{ from: "4.2.00", to: "4.2.00" }] },
    },
    {
      ...validRangeCompatibility,
      cubismEditor: { versions: ["5.3.03", "5.2.03"], ranges: [{ from: "5.2.03", to: "5.3.03" }] },
    },
    {
      ...validRangeCompatibility,
      cubismEditor: { versions: ["5.0.00", "5.3.04"], ranges: [{ from: "5.3.04", to: "5.0.00" }] },
    },
    {
      ...validRangeCompatibility,
      cubismEditor: { versions: ["5.0.00"], ranges: [{ from: "5.0.00", to: "5.3.04" }] },
    },
    { ...validRangeCompatibility, cubismEditor: { versions: ["5.0.00"], ranges: [] } },
  ];
  for (const candidate of malformed) {
    assert.equal(validateCompatibility(candidate), null);
    const doc = validateUpdateDocument(ready(candidate), "stable");
    assert.equal(doc.status, "ready");
    assert.equal(doc.release.compatibility, null);
  }
});
