import test from "node:test";
import assert from "node:assert/strict";
import { validateUpdateDocument, loadUpdateDocument } from "../../src/lib/releases/client.mjs";
import { readFileSync } from "node:fs";

function standardDoc() {
  const version = "1.2.3",
    tag = "v" + version,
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
    updatedAt: new Date().toISOString(),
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

function newDoc(channel = "beta") {
  const version = "0.67.0-beta.3",
    tag = "v" + version,
    root = `https://github.com/turboism/Turboism/releases/download/${tag}/`,
    names = [
      `TurboismInstaller-${version}-full.exe`,
      `TurboismInstaller-${version}-thin.exe`,
      `turboism-${version}-full.zip`,
      `turboism-${version}-thin.zip`,
    ];
  const kinds = ["windows-installer-full", "windows-installer-thin", "full", "thin"];
  const variants = ["full", "thin", "full", "thin"];
  const asset = (name) => ({
    name,
    key: `files/${"a".repeat(64)}/${name}`,
    url: root + name,
    size: 5678,
    sha256: "a".repeat(64),
    mediaType: name.endsWith(".zip") ? "application/zip" : "application/octet-stream",
  });
  return {
    schemaVersion: 1,
    channel,
    status: "ready",
    updatedAt: new Date().toISOString(),
    release: {
      version,
      tag,
      channel,
      buildNumber: 10428,
      sourceRevision: "c".repeat(40),
      publishedAt: "2026-09-15T00:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Notes for 0.67.0-beta.3",
      assets: names.map((name, i) => ({
        ...asset(name),
        kind: kinds[i],
        variant: variants[i],
        sources: [{ id: "github", url: root + name }],
        checksum: asset(name + ".sha256"),
      })),
    },
  };
}

test("standard API accepts exactly EXE and portable ZIP without variants", () => {
  const r = validateUpdateDocument(standardDoc(), "stable");
  assert.deepEqual(
    r.release.assets.map((a) => a.kind),
    ["windows-installer", "full"],
  );
  assert.deepEqual(
    r.release.assets.map((a) => a.variant),
    [null, null],
  );
  assert.deepEqual(
    r.release.assets.map((a) => a.platform),
    ["windows", null],
  );
  assert.equal(r.release.buildNumber, null);
});
test("retired full/thin layouts and variant declarations are rejected", () => {
  assert.throws(() => validateUpdateDocument(newDoc(), "beta"));
  for (const variant of ["full", "thin"]) {
    const d = standardDoc();
    d.release.assets[0].variant = variant;
    assert.throws(() => validateUpdateDocument(d, "stable"));
  }
});

test("invalid digest, unsafe source and mismatched channels are rejected", () => {
  for (const mutate of [
    (r) => (r.release.assets[0].sha256 = "wrong"),
    (r) => (r.release.assets[0].sources[0].url = "https://updates.turboism.dev/a"),
    (r) => (r.release.channel = "beta"),
    (r) => (r.release.buildNumber = 0),
    (r) => r.release.assets.pop(),
  ]) {
    const r = standardDoc();
    mutate(r);
    assert.throws(() => validateUpdateDocument(r, "stable"));
  }
});

test("load only calls new API and failures remain unavailable", async () => {
  const calls = [];
  const value = await loadUpdateDocument("stable", async (url) => {
    calls.push(url);
    return new Response(JSON.stringify(standardDoc()), {
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.equal(value.status, "ready");
  assert.deepEqual(calls, ["https://api.turboism.dev/v1/releases/stable.json"]);
  assert.equal(
    (await loadUpdateDocument("beta", async () => new Response("bad", { status: 500 }))).status,
    "unavailable",
  );
});

test("website presentation and server route never import the legacy resolver", () => {
  for (const f of ["src/app/download/page.tsx", "src/components/download-page.tsx"])
    assert.doesNotMatch(readFileSync(f, "utf8"), /updates\.turboism\.dev|@\/data\/releases/);
});

test("compatibility field accepts valid turboism.dev metadata and safely rejects malformed values", () => {
  const valid = {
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
  const withCompat = standardDoc();
  withCompat.release.compatibility = valid;
  assert.deepEqual(validateUpdateDocument(withCompat, "stable").release.compatibility, valid);
  assert.equal(validateUpdateDocument(standardDoc(), "stable").release.compatibility, null);
  for (const bad of [
    { ...valid, matrixUrl: "http://turboism.dev/docs/use/compatibility" },
    { ...valid, matrixUrl: "https://github.com/turboism/Turboism" },
    { ...valid, platforms: [] },
    { ...valid, cubismEditor: { versions: ["bad"], ranges: [{ from: "bad", to: "bad" }] } },
  ]) {
    const doc = standardDoc();
    doc.release.compatibility = bad;
    assert.equal(validateUpdateDocument(doc, "stable").release.compatibility, null);
  }
});

test("download page omits client and developer api section at the bottom", () => {
  const page = readFileSync("src/components/download-page.tsx", "utf8");
  assert.doesNotMatch(page, /<details\s+className=\{styles\.api\}/);
  assert.doesNotMatch(page, /text\.apiText/);
});
