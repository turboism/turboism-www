import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { validateDownloadCounts } from "../src/lib/releases/download-counts.mjs";
import { ownerSessionCookies } from "./owner-session-cookie.mjs";
import { existsSync } from "node:fs";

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
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:3000",
  api = "https://api.turboism.dev";
const live = process.env.COUNTS_LIVE_ONLY === "1",
  dir = "artifacts/counts",
  report = [];
await mkdir(dir, { recursive: true });
for (let i = 0; i < 45; i++) {
  try {
    const r = await fetch(origin + "/download", { signal: AbortSignal.timeout(25000) });
    await r.body?.cancel();
    if (r.ok) break;
  } catch {}
  if (i === 44) throw new Error("Download page did not start");
  await new Promise((r) => setTimeout(r, 1000));
}
const versions = { stable: "1.2.3", beta: "1.3.0-beta.1", nightly: "1.3.0-0.nightly.9" };
function release(channel) {
  const version = versions[channel],
    tag = "v" + version,
    base = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
  const a = (name) => ({
    name,
    key: `files/${"b".repeat(64)}/${name}`,
    url: base + name,
    size: 1234567,
    sha256: "b".repeat(64),
    mediaType: "application/octet-stream",
  });
  return {
    schemaVersion: 1,
    channel,
    status: "ready",
    updatedAt: "2026-09-11T00:00:00Z",
    release: {
      version,
      tag,
      channel,
      buildNumber: 9,
      sourceRevision: "a".repeat(40),
      publishedAt: "2026-09-11T00:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Browser-only fixture",
      assets: names.map((n, i) => ({
        ...a(n),
        kind: ["windows-installer", "full"][i],
        sources: [{ id: "github", url: base + n }],
        checksum: a(n + ".sha256"),
      })),
    },
  };
}
function stats(version, total = 1234) {
  return {
    schemaVersion: 1,
    version,
    tag: "v" + version,
    status: "ready",
    unit: "download_requests",
    total,
    official: { count: 0, since: "2026-09-11T00:00:00.000Z", dedupWindowSeconds: 1800 },
    github: { count: total, asOf: "2026-09-11T00:01:00.000Z" },
    asOf: "2026-09-11T00:01:00.000Z",
  };
}
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || defaultChromium,
});
const ownerCookies = ownerSessionCookies(origin);
// Visitors must never see statistics regardless of configuration; owner checks need the secret.
const ownerEnabled = ownerCookies.length > 0;
if (!ownerEnabled)
  console.log("Owner statistics checks skipped: AUTH_SESSION_SECRET is not configured.");
try {
  for (const width of [1440, 375, 320]) {
    const context = await browser.newContext({
        viewport: { width, height: 1000 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage(),
      errors = [];
    // Visitors must never receive the statistics or request them.
    const visitor = await browser.newContext({
        viewport: { width, height: 1000 },
        reducedMotion: "reduce",
      }),
      visitorPage = await visitor.newPage();
    const visitorRequests = [];
    visitorPage.on("request", (request) => {
      if (/\/v1\/downloads\//.test(request.url())) visitorRequests.push(request.url());
    });
    await visitorPage.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    await visitorPage.locator("main h1").waitFor();
    assert.equal(
      await visitorPage.locator("[data-download-count]").count(),
      0,
      "Visitors must not see download statistics",
    );
    assert.deepEqual(visitorRequests, [], "Visitors must not request download statistics");
    await visitor.close();
    if (!ownerEnabled) {
      await context.close();
      report.push({ test: "visitor-hidden", width, passed: true });
      continue;
    }
    await context.addCookies(ownerCookies);
    page.on("pageerror", (e) => errors.push(String(e)));
    let mode = "ready";
    const binaryRequests = [],
      routeProbes = [];
    page.on("request", (request) => {
      if (!/\/files\//.test(request.url())) return;
      // Background route comparison reads 256 KiB at a NONZERO offset;
      // only real downloads (or malformed probes) may affect download counts.
      const validProbe =
        request.method() === "GET" &&
        request.headers()["range"] === "bytes=1-262144" &&
        (request.url().startsWith(api + "/files/") ||
          request.url().startsWith("https://dl.turboism.dev/"));
      if (validProbe) routeProbes.push(request.url());
      else binaryRequests.push(request.url());
    });
    if (!live) {
      await page.route(api + "/v1/releases/*.json", async (route) => {
        const c = new URL(route.request().url()).pathname.split("/").pop().slice(0, -5);
        await route.fulfill({
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify(release(c)),
        });
      });
      await page.route(api + "/v1/downloads/*.json", async (route) => {
        const version = new URL(route.request().url()).pathname.split("/").pop().slice(0, -5);
        if (mode === "race" && version === versions.beta)
          await new Promise((r) => setTimeout(r, 800));
        let body = stats(version, version === versions.nightly ? 9 : 1234);
        if (mode === "race" && version === versions.beta) body = stats(version, 567);
        if (mode === "zero") body = stats(version, 0);
        if (mode === "partial")
          body = { ...body, status: "partial", total: null, github: { count: null, asOf: null } };
        if (mode === "wrong") body = stats("99.99.99");
        try {
          await route.fulfill({
            status: mode === "error" ? 503 : 200,
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
            body: JSON.stringify(body),
          });
        } catch {}
      });
    }
    await page.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    if (!live && (await page.locator('[data-release-status="unavailable"]').count())) {
      await page.locator('[data-release-status="unavailable"] button').click();
    }
    if (live && (await page.locator('[data-release-status="unavailable"]').count())) {
      report.push({ test: "public-statistics-unavailable", width, status: "unavailable" });
      await context.close();
      continue;
    }
    await page.locator("[data-download-count]").waitFor({ timeout: 30000 });
    const downloadCards = page.locator("article[data-asset-key]");
    await downloadCards.first().waitFor();
    for (const card of await downloadCards.all()) {
      const primary = card.locator("a[data-auto-source]");
      assert.equal(await primary.count(), 1, "Exactly one prominent download control");
      assert.equal(
        (await primary.textContent())?.includes("↓"),
        false,
        "No arrow glyph in the main button",
      );
      assert.equal(await card.locator("a").count(), 1, "Only the main download link remains");
      assert.equal(
        await card.locator('[aria-live="polite"]').count(),
        0,
        "Do not expose automatic routing labels",
      );
    }
    if (live) {
      const version = await page
        .locator("[data-download-count]")
        .getAttribute("data-count-version");
      const r = await fetch(`${api}/v1/downloads/${version}.json`);
      if (r.status === 200) {
        const body = validateDownloadCounts(await r.json(), version);
        assert.equal(body.status, "ready");
        await page.waitForFunction(
          () => !document.querySelector("[data-count-total]")?.textContent.includes("—"),
        );
        report.push({ test: "public-statistics", width, body });
      } else {
        report.push({ test: "public-statistics-api-offline", width, status: r.status });
      }
    } else
      await page.waitForFunction(() =>
        document.querySelector("[data-count-total]")?.textContent.includes("1,234"),
      );
    assert.equal(
      await page
        .locator("[data-download-count]")
        .evaluate((n) => n.previousElementSibling?.getAttribute("href")?.includes("/commit/")),
      true,
    );
    const header = page.locator("header.tb-header");
    for (const lang of ["zh", "en", "ja"]) {
      const desktop = header.locator(".tb-header-row > .tb-language .tb-locale"),
        language = lang === "zh" ? "zh-CN" : lang;
      if (await desktop.isVisible()) await desktop.locator(`button[lang="${language}"]`).click();
      else {
        await header.locator(".tb-menu > summary").click();
        await header.locator(`.tb-menu-panel button[lang="${language}"]`).click();
        await header.locator(".tb-menu > summary").click();
      }
      await page.waitForFunction((l) => document.documentElement.lang === l, language);
      await page.evaluate(() => document.fonts.ready);
      const control = page.locator("[data-download-count] summary");
      await control.click();
      await page.locator("[data-count-details]").waitFor({ state: "visible" });
      const panel = page.locator("[data-count-details]");
      // Ready details contain only the heading, source totals and collection date.
      assert.equal(
        await panel.locator("p").count(),
        2,
        "No policy/history paragraphs in the download hover",
      );
      const time = panel.locator("time");
      if ((await time.count()) === 1) {
        assert.ok(Number.isFinite(Date.parse(await time.getAttribute("datetime"))));
        assert.ok(
          (await control.getAttribute("title")).includes(await time.textContent()),
          "Native hover also retains the collection date",
        );
      } else {
        assert.equal(live, true, "Fixture statistics must retain their collection date");
        assert.ok(
          (await control.getAttribute("title")).length > 0,
          "Unavailable live statistics retain an accessible title",
        );
      }
      const bounds = await panel.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
      );
      if (!live) {
        assert.equal(await page.locator("[data-count-official]").textContent(), "0");
        assert.equal(await page.locator("[data-count-github]").textContent(), "1,234");
      }
      await page.screenshot({
        path: `${dir}/${live ? "live" : "fixture"}-${lang}-${width}.png`,
        fullPage: false,
      });
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("[data-download-count]").getAttribute("open"), null);
      await control.click();
      await page.locator("main h1").click();
      assert.equal(await page.locator("[data-download-count]").getAttribute("open"), null);
      report.push({ test: "layout-and-breakdown", live, width, lang, passed: true });
    }
    if (!live) {
      await page.route(api + "/v1/releases/*.json", async (route) => {
        const c = new URL(route.request().url()).pathname.split("/").pop().slice(0, -5);
        await route.fulfill({
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify(release(c)),
        });
      });
      for (const channel of ["beta", "stable"]) {
        await page.locator(`[data-channel=${channel}]`).click();
        await page.waitForFunction(
          (v) =>
            document.querySelector("[data-download-count]")?.getAttribute("data-count-version") ===
            v,
          versions[channel],
        );
        await page.waitForFunction(
          (n) => document.querySelector("[data-count-total]")?.textContent.includes(n),
          "1,234",
        );
      }
      for (const state of ["zero", "partial", "wrong", "error"]) {
        mode = state;
        await page.locator("[data-channel=stable]").click();
        await page.locator("article").first().waitFor();
        await page.waitForFunction(
          (expected) =>
            document.querySelector("[data-count-total]")?.textContent.includes(expected),
          state === "zero" ? "0" : "—",
        );
        assert.equal(await page.locator("article").count(), 1);
      }
      mode = "race";
      await page.locator("[data-channel=beta]").click();
      await page.waitForFunction(
        (v) =>
          document.querySelector("[data-count-version]")?.getAttribute("data-count-version") === v,
        versions.beta,
      );
      await page.locator("[data-channel=stable]").click();
      await page.waitForFunction(
        (v) =>
          document.querySelector("[data-count-version]")?.getAttribute("data-count-version") === v,
        versions.stable,
      );
      await page.waitForTimeout(1000);
      assert.ok((await page.locator("[data-count-total]").textContent()).includes("1,234"));
      report.push({ test: "two-channels-zero-partial-error-race", width, passed: true });
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(
      binaryRequests,
      [],
      "Reading statistics must not initiate full or counted downloads",
    );
    assert.ok(routeProbes.length <= 2, "Only one pair of bounded source probes per page");
    report.push({
      test: "route-probes-do-not-start-downloads",
      width,
      probes: routeProbes.length,
      passed: true,
    });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
}
console.log("Download counts, source details, responsive layouts and optional analytics verified.");
