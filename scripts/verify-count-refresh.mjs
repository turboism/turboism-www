import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { ownerSessionCookies } from "./owner-session-cookie.mjs";

let playwrightModule = process.env.PLAYWRIGHT_MODULE || "playwright";
try {
  createRequire(import.meta.url)(playwrightModule);
} catch {
  if (existsSync("/tmp/download-qa/node_modules/playwright")) {
    playwrightModule = "/tmp/download-qa/node_modules/playwright";
  } else if (existsSync("/opt/dev/projects/turboism.dev/chat/node_modules/playwright")) {
    playwrightModule = "/opt/dev/projects/turboism.dev/chat/node_modules/playwright";
  }
}
const { chromium } = createRequire(import.meta.url)(playwrightModule);
const defaultChromium = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:3000";
const api = "https://api.turboism.dev",
  repo = "https://github.com/turboism/Turboism";
const version = "1.2.3",
  tag = "v" + version,
  hash = "b".repeat(64),
  date = "2026-09-11T00:00:00Z";
const names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
const artifact = (name) => ({
  name,
  key: `files/${hash}/${name}`,
  url: `${api}/files/${hash}/${name}`,
  sha256: hash,
  size: 1024,
});
const assets = names.map((name, i) => ({
  ...artifact(name),
  kind: ["windows-installer", "full"][i],
  sources: [
    { id: "official", url: artifact(name).url },
    { id: "github", url: `${repo}/releases/download/${tag}/${name}` },
  ],
  checksum: artifact(name + ".sha256"),
}));
const document = {
  schemaVersion: 1,
  channel: "stable",
  status: "ready",
  updatedAt: date,
  release: {
    version,
    tag,
    channel: "stable",
    buildNumber: 1,
    sourceRevision: "a".repeat(40),
    publishedAt: date,
    githubReleaseUrl: `${repo}/releases/tag/${tag}`,
    changelogUrl: `${repo}/releases/tag/${tag}`,
    notes: "Download refresh test",
    assets,
  },
};
const dir = "artifacts/count-refresh",
  report = [];
await mkdir(dir, { recursive: true });
for (let i = 0; i < 45; i++) {
  try {
    const r = await fetch(origin + "/download", { signal: AbortSignal.timeout(25000) });
    await r.body?.cancel();
    if (r.ok) break;
  } catch {}
  if (i === 44) throw new Error("Download page did not start");
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || defaultChromium,
});
const ownerCookies = ownerSessionCookies(origin);
// Statistics are owner-only, so this script needs the sealing secret. Without it the
// visitor-hidden guarantee is still asserted by verify-download-counts.mjs.
if (ownerCookies.length === 0) {
  await browser.close();
  console.log("Skipped owner counter refresh: AUTH_SESSION_SECRET is not configured.");
  process.exit(0);
}
try {
  for (const width of [1440, 375]) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    await context.addCookies(ownerCookies);
    const page = await context.newPage(),
      errors = [],
      official = [3, 3];
    let reads = 0,
      binaries = 0;
    page.on("pageerror", (error) => errors.push(String(error)));
    await context.route(api + "/v1/releases/stable.json", (route) =>
      route.fulfill({ json: document, headers: { "Access-Control-Allow-Origin": "*" } }),
    );
    await context.route(api + "/v1/downloads/**", (route) => {
      reads++;
      const files = assets.map((asset, i) => ({
        key: asset.key,
        name: asset.name,
        sha256: asset.sha256,
        official: official[i],
        github: 7,
        total: official[i] + 7,
      }));
      return route.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: {
          schemaVersion: 1,
          status: "ready",
          version,
          tag,
          unit: "download_requests",
          assets: files,
          total: official.reduce((a, b) => a + b, 14),
          official: {
            count: official.reduce((a, b) => a + b, 0),
            since: date,
            dedupWindowSeconds: 1800,
          },
          github: { count: 14, asOf: date },
          asOf: date,
        },
      });
    });
    await context.route(api + "/files/**", async (route) => {
      const i = assets.findIndex((asset) => asset.url === route.request().url());
      // The unmocked live beta release may be large enough to trigger the page's
      // uncounted offset-1 Range probe (see automatic-source.mjs); it is not a download.
      if (i < 0 && /^bytes=[1-9]\d*-/.test(route.request().headers().range ?? ""))
        return route.abort();
      assert.ok(i >= 0, "Only an explicitly clicked binary is requested");
      binaries++;
      official[i]++;
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${assets[i].name}"`,
          "Access-Control-Allow-Origin": "*",
        },
        body: Buffer.alloc(1024),
      });
    });
    await page.goto(origin + "/download?channel=beta", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    await page.locator("[data-channel=stable]").click();
    const total = () => page.locator("[data-count-total]").textContent();
    const waitTotal = (expected) =>
      page.waitForFunction(
        (n) =>
          Number(
            document.querySelector("[data-count-total]")?.textContent.replace(/[^0-9]/g, ""),
          ) === n,
        expected,
        { timeout: 8000 },
      );
    await waitTotal(20);
    // This fails on the original one-shot hook: no new fetch happens on focus.
    official[0]++;
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await waitTotal(21);
    report.push({ width, test: "focus rereads authoritative totals", passed: true });
    const readsBefore = reads;
    for (const [position, expected] of [
      [0, 22],
      [1, 23],
    ]) {
      const primary =
        position === 0
          ? page.locator("article a[aria-label]").first()
          : page.locator("[data-portable-section] a[data-auto-source]").first();
      assert.equal(
        await primary.getAttribute("href"),
        assets[position].url,
        "Original official download remains primary",
      );
      await Promise.all([page.waitForEvent("download"), primary.click()]);
      await waitTotal(expected);
    }
    assert.ok(reads > readsBefore);
    assert.equal(binaries, 2);
    report.push({
      width,
      test: "channel totals refresh on download without reloading",
      passed: true,
      total: await total(),
    });
    // Reopening the statistics details also refreshes, without downloading anything.
    official[1]++;
    await page.locator("[data-download-count] summary").click();
    await waitTotal(24);
    assert.equal(binaries, 2);
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${dir}/refreshed-${width}.png`, fullPage: false });
    await context.close();
  }
} catch (error) {
  report.push({ passed: false, error: String(error) });
  throw error;
} finally {
  await browser.close();
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
}
console.log("Download refresh regression passed:", JSON.stringify(report));
