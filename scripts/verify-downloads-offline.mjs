/** Isolated UI QA for server-rendered /download navigation, locales, and mirror routing. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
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
  api = "https://api.turboism.dev",
  dir = "artifacts/downloads-offline";
const ROUTE_CACHE_STORAGE_KEY = "turboism:download-route:v1";
const PROBE_OFFSET = 1;
const PROBE_BYTES = 262144;
const DEFAULT_PROBE_ASSET_SIZE = 1234567;
const PROBE_BODY = Buffer.alloc(PROBE_BYTES);
const assetSizes = new Map();
await mkdir(dir, { recursive: true });
await mkdir("artifacts", { recursive: true });
const report = {
  scope:
    "Server-rendered /download UI QA: validates App Router channel navigation, locales, RSC release notes, and mirror probes",
  checks: [],
};

async function loadAssetSizes() {
  for (const channel of ["stable", "beta"]) {
    try {
      const response = await fetch(`${api}/v1/releases/${channel}.json`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) continue;
      const doc = await response.json();
      for (const asset of doc?.release?.assets ?? []) {
        if (
          typeof asset?.key === "string" &&
          Number.isSafeInteger(asset?.size) &&
          asset.size > PROBE_OFFSET
        ) {
          assetSizes.set(asset.key, asset.size);
        }
      }
    } catch {}
  }
}

async function installMirrorProbeMocks(page, winner = "official") {
  await page.addInitScript((storageKey) => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {}
  }, ROUTE_CACHE_STORAGE_KEY);

  const handleProbe = async (route, succeed) => {
    try {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
            "Access-Control-Allow-Headers": "Range",
          },
        });
        return;
      }
      if (succeed) {
        const url = route.request().url();
        const filesIndex = url.indexOf("/files/");
        const assetKey = filesIndex >= 0 ? url.slice(filesIndex + 1) : "";
        const totalSize = assetSizes.get(assetKey) ?? DEFAULT_PROBE_ASSET_SIZE;
        const last = Math.min(PROBE_OFFSET + PROBE_BYTES - 1, totalSize - 1);
        const expectedBytes = last - PROBE_OFFSET + 1;
        const body =
          expectedBytes === PROBE_BODY.byteLength ? PROBE_BODY : Buffer.alloc(expectedBytes);
        await route.fulfill({
          status: 206,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Range": `bytes ${PROBE_OFFSET}-${last}/${totalSize}`,
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Expose-Headers": "Content-Range",
          },
          body,
        });
        return;
      }
      await route.fulfill({
        status: 503,
        headers: {
          "Content-Type": "text/plain",
          "Access-Control-Allow-Origin": "*",
        },
        body: "Service Unavailable",
      });
    } catch {}
  };

  await page.route(api + "/files/**", (route) => handleProbe(route, winner === "official"));
  await page.route("https://dl.turboism.dev/**", (route) => handleProbe(route, winner === "edge"));
}

await loadAssetSizes();

for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(origin + "/download", { signal: AbortSignal.timeout(25000) });
    if (r.ok) break;
  } catch {}
  if (i === 59) throw new Error("Page did not start");
  await new Promise((r) => setTimeout(r, 1000));
}

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || defaultChromium,
});

try {
  for (const width of [1440, 375]) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    const clientReleaseApiRequests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (req) => {
      if (req.url().startsWith(api + "/v1/releases/")) {
        clientReleaseApiRequests.push(req.url());
      }
    });

    await installMirrorProbeMocks(page, "official");
    await page.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    const header = page.locator("header.tb-header");
    await header.waitFor();
    assert.equal(await page.locator("main h1").count(), 1);
    const initialState = (await page.locator("[data-release-status]").count())
      ? await page.locator("[data-release-status]").getAttribute("data-release-status")
      : "ready";
    report.checks.push({
      test: "server-rendered-page",
      width,
      actualState: initialState,
    });

    // Switch channel to beta via App Router navigation, then back to stable
    await page.locator("[data-channel=beta]").click();
    await page.waitForFunction(
      () =>
        window.location.search.includes("channel=beta") &&
        document.querySelector("[data-active-channel]")?.getAttribute("data-active-channel") ===
          "beta" &&
        document.querySelector("[aria-busy]")?.getAttribute("aria-busy") === "false",
    );

    await page.locator("[data-channel=stable]").click();
    await page.waitForFunction(
      () =>
        !window.location.search.includes("channel=beta") &&
        document.querySelector("[data-active-channel]")?.getAttribute("data-active-channel") ===
          "stable" &&
        document.querySelector("[aria-busy]")?.getAttribute("aria-busy") === "false",
    );

    // Browser history navigation stays synced with App Router without full reload errors
    await page.goBack();
    await page.waitForFunction(
      () =>
        window.location.search.includes("channel=beta") &&
        document.querySelector("[data-active-channel]")?.getAttribute("data-active-channel") ===
          "beta",
    );
    await page.goForward();
    await page.waitForFunction(
      () =>
        !window.location.search.includes("channel=beta") &&
        document.querySelector("[data-active-channel]")?.getAttribute("data-active-channel") ===
          "stable",
    );
    report.checks.push({ test: "app-router-channel-navigation", width, passed: true });

    // Switch across all 4 locales and verify RSC refresh + layout
    for (const locale of ["en", "zh", "ja", "ko"]) {
      if (width < 1200) await header.locator("summary").click();
      await header
        .locator(
          width < 1200 ? ".tb-menu-panel .tb-locale" : ".tb-header-row > .tb-language .tb-locale",
        )
        .locator(`button[lang="${locale === "zh" ? "zh-CN" : locale}"]`)
        .click();
      if (width < 1200) await header.locator("summary").click();
      await page.waitForFunction(
        (l) => document.documentElement.lang === (l === "zh" ? "zh-CN" : l),
        locale,
      );
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);

      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );

      const keys = await page
        .locator("[data-asset-key]")
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-asset-key")));
      assert.equal(
        new Set(keys).size,
        keys.length,
        "Every data-asset-key on the page must be unique",
      );

      if ((await page.locator("article[data-asset-key]").count()) > 0) {
        assert.equal(await page.locator("article[data-asset-key]").count(), 1);
        assert.equal(await page.locator("[data-variant-toggle]").count(), 0);

        if ((await page.locator("[data-portable-section]").count()) > 0) {
          const portableText = await page.locator("[data-portable-section]").textContent();
          assert.match(portableText, /ZIP/);
          assert.doesNotMatch(portableText, /GraalJS/);
          const expectedPortableHint = {
            en: "Manual installation; includes all bundled plugins",
            zh: "手动安装，内置全部随包插件",
            ja: "手動インストール。全同梱プラグインを含む",
            ko: "수동 설치, 전체 번들 플러그인 포함",
          }[locale];
          assert.ok(
            portableText.includes(expectedPortableHint),
            `Portable section should include ${locale} portableHint`,
          );
        }

        const notesLocator = page.locator("[data-notes-language]");
        if ((await notesLocator.count()) > 0) {
          assert.equal(await notesLocator.locator("script").count(), 0);
        }

        assert.equal(
          await page.locator("[data-compatibility-link]").getAttribute("href"),
          `/docs/${locale}/use/compatibility`,
        );
      }

      await page.screenshot({ path: `${dir}/fixture-${locale}-${width}.png`, fullPage: true });
      if (width === 1440 && (locale === "zh" || locale === "en")) {
        await page.screenshot({ path: `artifacts/download-${locale}.png`, fullPage: true });
      }
      report.checks.push({ test: "locale-layout", width, locale, passed: true });
    }

    assert.deepEqual(
      clientReleaseApiRequests,
      [],
      "Browser must not directly fetch /v1/releases/*.json during App Router navigation",
    );
    assert.deepEqual(errors, []);
    await context.close();
  }

  // Verify edge route selection when an official-mirrored release is available
  const edgeContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  try {
    const edgePage = await edgeContext.newPage();
    const edgeErrors = [];
    edgePage.on("pageerror", (e) => edgeErrors.push(String(e)));

    await installMirrorProbeMocks(edgePage, "edge");
    await edgePage.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    await edgePage.waitForLoadState("networkidle");

    const primaryLink = edgePage.locator("article a[aria-label]").first();
    if ((await primaryLink.count()) > 0) {
      const href = await primaryLink.getAttribute("href");
      if (href?.startsWith(api + "/")) {
        await edgePage
          .locator('article a[aria-label][data-auto-source="edge"]')
          .first()
          .waitFor({ timeout: 10000 });
        assert.match(
          await primaryLink.getAttribute("href"),
          /^https:\/\/api\.turboism\.dev\/v1\/downloads\/start\/stable\/files\//,
        );
        report.checks.push({ test: "edge-route-selection", width: 1440, passed: true });
      }
    }
    assert.deepEqual(edgeErrors, []);
  } finally {
    await edgeContext.close();
  }
} finally {
  await browser.close();
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
}

console.log("Offline UI checks passed for server-rendered /download navigation and RSC notes.");
