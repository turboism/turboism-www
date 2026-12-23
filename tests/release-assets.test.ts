import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { verifyReleaseAssets } from "../scripts/verify-release-assets.mjs";

const version = "1.2.3";
const manifestUrl = `https://updates.turboism.dev/turboism/releases/${version}/release.json`;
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
const bodies = Object.fromEntries(
  names.map((name, index) => [name, Buffer.from(`${name}:${"x".repeat(index + 1)}`)]),
);

function manifest() {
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
    assets: names.map((name) => {
      const body = bodies[name]!;
      const key = `turboism/releases/${version}/${name}`;
      return {
        name,
        key,
        url: `https://updates.turboism.dev/${key}`,
        mediaType: "application/octet-stream",
        size: body.byteLength,
        sha256: createHash("sha256").update(body).digest("hex"),
      };
    }),
  };
}

function verifierFetch(
  release = manifest(),
  corruptAsset?: string,
  badRange = false,
  omitLength?: "full" | "range",
) {
  const requests: Array<{ url: string; range: string | null }> = [];
  const implementation = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const range = new Headers(init?.headers).get("range");
    requests.push({ url, range });
    if (url === manifestUrl) {
      return response(JSON.stringify(release), 200, url, {
        "content-type": "application/json",
      });
    }
    const asset = release.assets.find((value) => value.url === url);
    assert.ok(asset);
    const original = bodies[asset.name]!;
    const body = corruptAsset === asset.name ? Buffer.from(`${original}corrupt`) : original;
    if (range !== null) {
      const match = /^bytes=0-(\d+)$/.exec(range);
      assert.ok(match);
      const end = Number(match[1]);
      const part = body.subarray(0, end + 1);
      return response(part, 206, url, {
        "accept-ranges": "bytes",
        ...(omitLength === "range" ? {} : { "content-length": String(part.byteLength) }),
        "content-range": badRange ? `bytes 1-${end}/${asset.size}` : `bytes 0-${end}/${asset.size}`,
      });
    }
    return response(
      body,
      200,
      url,
      omitLength === "full" ? {} : { "content-length": String(body.byteLength) },
    );
  };
  return { requests, implementation };
}

function response(body: BodyInit, status: number, url: string, headers: HeadersInit) {
  const result = new Response(body, { status, headers });
  Object.defineProperty(result, "url", { value: url });
  return result;
}

test("streams and hashes all eight assets after exact range probes", async () => {
  const fixture = verifierFetch();
  await verifyReleaseAssets(manifestUrl, fixture.implementation);
  assert.equal(fixture.requests.length, 17);
  for (const name of names) {
    const url = `https://updates.turboism.dev/turboism/releases/${version}/${name}`;
    assert.equal(fixture.requests.filter((request) => request.url === url).length, 2);
    assert.equal(
      fixture.requests.filter((request) => request.url === url && request.range !== null).length,
      1,
    );
  }
});

test("rejects a full asset whose size or digest differs", async () => {
  const fixture = verifierFetch(manifest(), names[0]);
  await assert.rejects(
    verifyReleaseAssets(manifestUrl, fixture.implementation),
    /exceeds its declared size|content-length does not match/,
  );
});

test("rejects invalid range semantics", async () => {
  const fixture = verifierFetch(manifest(), undefined, true);
  await assert.rejects(
    verifyReleaseAssets(manifestUrl, fixture.implementation),
    /content-range does not match/,
  );
});

test("rejects a full asset without content-length", async () => {
  const fixture = verifierFetch(manifest(), undefined, false, "full");
  await assert.rejects(
    verifyReleaseAssets(manifestUrl, fixture.implementation),
    /missing content-length/,
  );
});

test("rejects a range response without content-length", async () => {
  const fixture = verifierFetch(manifest(), undefined, false, "range");
  await assert.rejects(
    verifyReleaseAssets(manifestUrl, fixture.implementation),
    /missing content-length/,
  );
});
