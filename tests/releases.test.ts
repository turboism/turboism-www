import assert from "node:assert/strict";
import test from "node:test";
import {
  artifactGuidance,
  artifactKind,
  formatArtifactSize,
  parseDownloadCounts,
  parseReleaseManifest,
  parseStableChannelManifest,
} from "../src/data/releases";

const version = "1.2.3";
const manifestUrl = `https://updates.turboism.dev/turboism/releases/${version}/release.json`;

function artifact(name: string, index: number) {
  const key = `turboism/releases/${version}/${name}`;
  return {
    name,
    key,
    url: `https://updates.turboism.dev/${key}`,
    mediaType: name.endsWith(".sha256") ? "text/plain; charset=utf-8" : "application/octet-stream",
    size: 1_000 + index,
    sha256: `${index}`.padStart(64, "a"),
  };
}

function releaseManifest() {
  const names = [
    `TurboismInstaller-${version}.exe`,
    `TurboismInstaller-${version}.exe.sha256`,
    `TurboismInstaller-${version}.jar`,
    `TurboismInstaller-${version}.jar.sha256`,
    `turboism-${version}-full.zip`,
    `turboism-${version}-full.zip.sha256`,
    `turboism-${version}-lite.zip`,
    `turboism-${version}-lite.zip.sha256`,
  ];
  return {
    schemaVersion: 2,
    product: "turboism",
    version,
    tag: `v${version}`,
    sourceRevision: "1".repeat(40),
    publishedAt: "2026-01-02T12:00:00.000Z",
    githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/v${version}`,
    changelogUrl: `https://github.com/turboism/Turboism/blob/v${version}/CHANGELOG.md`,
    provenance: {
      repository: "turboism/Turboism",
      workflow: ".github/workflows/release.yml",
      runId: "123456789",
      runAttempt: 1,
    },
    assets: names.map(artifact),
  };
}

test("parses the strict stable channel pointer", () => {
  assert.deepEqual(
    parseStableChannelManifest({
      schemaVersion: 2,
      channel: "stable",
      version,
      releaseManifest: manifestUrl,
      releaseManifestSha256: "3".repeat(64),
      updatedAt: "2026-01-02T12:01:00.000Z",
    }),
    {
      schemaVersion: 2,
      channel: "stable",
      version,
      releaseManifest: manifestUrl,
      releaseManifestSha256: "3".repeat(64),
      updatedAt: "2026-01-02T12:01:00.000Z",
    },
  );
});

test("rejects unknown channel fields", () => {
  assert.throws(
    () =>
      parseStableChannelManifest({
        schemaVersion: 2,
        channel: "stable",
        version,
        releaseManifest: manifestUrl,
        releaseManifestSha256: "3".repeat(64),
        updatedAt: "2026-01-02T12:01:00.000Z",
        ignored: true,
      }),
    /missing or unknown fields/,
  );
});

test("parses a strict release with exactly eight canonical artifacts", () => {
  const parsed = parseReleaseManifest(releaseManifest(), manifestUrl);
  assert.equal(parsed.assets.length, 8);
  assert.equal(parsed.version, version);
  assert.equal(
    parsed.assets[0]?.key,
    `turboism/releases/${version}/TurboismInstaller-${version}.exe`,
  );
});

test("rejects release manifests with seven or nine artifacts", () => {
  const seven = releaseManifest();
  seven.assets.pop();
  assert.throws(() => parseReleaseManifest(seven, manifestUrl), /exactly 8 artifacts/);

  const nine = releaseManifest();
  nine.assets.push(artifact(`extra-${version}.zip`, 8));
  assert.throws(() => parseReleaseManifest(nine, manifestUrl), /exactly 8 artifacts/);
});

test("rejects noncanonical artifact URLs and mismatched tags", () => {
  const badUrl = releaseManifest();
  badUrl.assets[0]!.url = "https://example.com/file.exe";
  assert.throws(() => parseReleaseManifest(badUrl, manifestUrl), /updates.turboism.dev/);

  const badTag = releaseManifest();
  badTag.tag = "v9.9.9";
  assert.throws(() => parseReleaseManifest(badTag, manifestUrl), /tag does not match/);
});

test("rejects duplicate keys and unknown release fields", () => {
  const duplicate = releaseManifest();
  duplicate.assets[1] = { ...duplicate.assets[0]! };
  assert.throws(() => parseReleaseManifest(duplicate, manifestUrl), /must be unique/);

  assert.throws(
    () =>
      parseReleaseManifest(
        {
          ...releaseManifest(),
          compatibility: ["5.3.02"],
        },
        manifestUrl,
      ),
    /missing or unknown fields/,
  );
});

test("rejects noncanonical release identity and artifact sets", () => {
  const wrongRepository = releaseManifest();
  wrongRepository.githubReleaseUrl = `https://github.com/example/Turboism/releases/tag/v${version}`;
  assert.throws(
    () => parseReleaseManifest(wrongRepository, manifestUrl),
    /GitHub release URL is not canonical/,
  );

  const wrongProvenance = releaseManifest();
  wrongProvenance.provenance.repository = "example/Turboism";
  assert.throws(
    () => parseReleaseManifest(wrongProvenance, manifestUrl),
    /canonical release workflow/,
  );

  const arbitraryArtifacts = releaseManifest();
  arbitraryArtifacts.assets = Array.from({ length: 8 }, (_, index) =>
    artifact(`arbitrary-${index}.bin`, index),
  );
  assert.throws(
    () => parseReleaseManifest(arbitraryArtifacts, manifestUrl),
    /canonical artifact set/,
  );
});

test("rejects prerelease versions and noncanonical timestamps", () => {
  assert.throws(
    () =>
      parseStableChannelManifest({
        schemaVersion: 2,
        channel: "stable",
        version: "1.2.3-preview",
        releaseManifest:
          "https://updates.turboism.dev/turboism/releases/1.2.3-preview/release.json",
        releaseManifestSha256: "3".repeat(64),
        updatedAt: "2026-01-02T12:01:00.000Z",
      }),
    /invalid format/,
  );

  assert.throws(
    () =>
      parseStableChannelManifest({
        schemaVersion: 2,
        channel: "stable",
        version,
        releaseManifest: manifestUrl,
        releaseManifestSha256: "3".repeat(64),
        updatedAt: "2026-02-30T12:01:00.000Z",
      }),
    /exact UTC timestamp/,
  );
});

test("validates one count for every requested object key", () => {
  const keys = releaseManifest().assets.map((value) => value.key);
  const counts = parseDownloadCounts(
    {
      schemaVersion: 1,
      asOf: "2026-01-02T12:02:00.000Z",
      counts: keys.map((key, index) => ({ key, count: index })),
    },
    keys,
  );
  assert.equal(counts.counts.length, 8);
  assert.equal(counts.counts[7]?.count, 7);
});

test("rejects missing, duplicate, and negative download counts", () => {
  const keys = releaseManifest().assets.map((value) => value.key);
  assert.throws(
    () =>
      parseDownloadCounts(
        {
          schemaVersion: 1,
          asOf: "2026-01-02T12:02:00.000Z",
          counts: keys.slice(1).map((key) => ({ key, count: 0 })),
        },
        keys,
      ),
    /one row for every requested artifact/,
  );

  assert.throws(
    () =>
      parseDownloadCounts(
        {
          schemaVersion: 1,
          asOf: "2026-01-02T12:02:00.000Z",
          counts: keys.map((key, index) => ({ key: index === 7 ? keys[0] : key, count: 0 })),
        },
        keys,
      ),
    /unknown or duplicate/,
  );

  assert.throws(
    () =>
      parseDownloadCounts(
        {
          schemaVersion: 1,
          asOf: "2026-01-02T12:02:00.000Z",
          counts: keys.map((key, index) => ({ key, count: index === 0 ? -1 : 0 })),
        },
        keys,
      ),
    /non-negative safe integer/,
  );
});

test("formats sizes and gives meaningful artifact guidance", () => {
  assert.equal(formatArtifactSize(999), "999 B");
  assert.equal(formatArtifactSize(1_500), "1.5 kB");
  assert.equal(formatArtifactSize(76_600_000), "76.6 MB");
  assert.equal(artifactKind(`TurboismInstaller-${version}.exe`), "Windows");
  assert.equal(artifactKind(`TurboismInstaller-${version}.exe.sha256`), "Checksum");
  assert.match(artifactGuidance(`turboism-${version}-full.zip`), /plugin bundle/);
  assert.match(artifactGuidance(`turboism-${version}-lite.zip`), /without/);
});
