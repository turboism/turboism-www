import test from "node:test";
import assert from "node:assert/strict";
import { validateUpdateDocument, loadUpdateDocument } from "../../src/lib/releases/client.mjs";
import { readFileSync } from "node:fs";

test("download page exposes stable and beta and resolves old nightly URLs to stable", () => {
  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  const route = readFileSync(new URL("../../src/app/download/page.tsx", import.meta.url), "utf8");
  assert.match(page, /\(\['stable','beta'\] as const\)\.map/);
  assert.doesNotMatch(page, /text\.nightly(?:Warning|Hint)/);
  assert.match(route, /const channel=requested\s*===\s*'beta'\s*\?\s*requested\s*:\s*'stable'/);
  assert.doesNotMatch(route, /nightly/);
});
function fixture(channel = "nightly") {
  const version =
      channel === "nightly" ? "1.2.4-0.nightly.42" : channel === "beta" ? "1.2.4-beta.2" : "1.2.4",
    tag = "v" + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
  const asset = (name) => ({
    name,
    key: `files/${"a".repeat(64)}/${name}`,
    url: root + name,
    sha256: "a".repeat(64),
    size: 1234,
  });
  return {
    schemaVersion: 1,
    channel,
    status: "ready",
    updatedAt: "2026-09-09T00:00:00Z",
    release: {
      version,
      tag,
      channel,
      buildNumber: 42,
      sourceRevision: "b".repeat(40),
      publishedAt: "2026-09-09T00:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Development build",
      assets: names.map((name, i) => ({
        ...asset(name),
        kind: ["windows-installer", "full"][i],
        sources: [{ id: "github", url: root + name }],
        checksum: asset(name + ".sha256"),
      })),
    },
  };
}
test("nightly has its own validated API channel with the real build number", () => {
  const data = validateUpdateDocument(fixture(), "nightly");
  assert.equal(data.release.buildNumber, 42);
  assert.equal(data.release.version, "1.2.4-0.nightly.42");
});
test("nightly cannot masquerade as beta or stable even when envelope is relabeled", () => {
  for (const channel of ["stable", "beta"]) {
    const d = fixture();
    d.channel = channel;
    d.release.channel = channel;
    assert.throws(() => validateUpdateDocument(d, channel));
  }
  const beta = fixture("beta");
  beta.channel = "nightly";
  beta.release.channel = "nightly";
  assert.throws(() => validateUpdateDocument(beta, "nightly"));
});
test("only fetch the nightly endpoint; explicit empty is not a made up build", async () => {
  const seen = [];
  const data = await loadUpdateDocument("nightly", async (url) => {
    seen.push(url);
    return Response.json({
      schemaVersion: 1,
      channel: "nightly",
      status: "not_published",
      updatedAt: "2026-09-09T00:00:00Z",
      release: null,
    });
  });
  assert.deepEqual(seen, ["https://api.turboism.dev/v1/releases/nightly.json"]);
  assert.equal(data.status, "not_published");
  assert.equal(data.release, null);
});
