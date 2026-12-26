// Shared Playwright verification harness for /download browser checks.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

export const DEFAULT_ORIGIN = "http://127.0.0.1:3000";
export const API_ORIGIN = "https://api.turboism.dev";
export const EDGE_ORIGIN = "https://dl.turboism.dev";
export const ROUTE_CACHE_STORAGE_KEY = "turboism:download-route:v1";
export const DOWNLOAD_VIEWPORT_WIDTHS = [1440, 375];
export const DOWNLOAD_LOCALES = ["en", "zh", "ja", "ko"];
export const PROBE_OFFSET = 1;
export const PROBE_BYTES = 262144;
export const DEFAULT_PROBE_ASSET_SIZE = 1234567;

const PROBE_BODY = Buffer.alloc(PROBE_BYTES);
const FALLBACK_PLAYWRIGHT_PATHS = [
  "/tmp/download-qa/node_modules/playwright",
  "/opt/dev/projects/turboism.dev/chat/node_modules/playwright",
];
const SYSTEM_CHROMIUM_PATHS = ["/usr/bin/chromium", "/usr/bin/google-chrome"];

/**
 * Resolves the Playwright module specifier or isolated installation path.
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function resolvePlaywrightModule(env = process.env) {
  const require = createRequire(import.meta.url);
  const configured = env.PLAYWRIGHT_MODULE || "playwright";
  try {
    require.resolve(configured);
    return configured;
  } catch {
    for (const candidate of FALLBACK_PLAYWRIGHT_PATHS) {
      if (existsSync(candidate)) {
        return candidate;
      }
    }
    return configured;
  }
}

/**
 * Loads Playwright from the configured or fallback runtime path.
 * @param {Record<string, string | undefined>} [env]
 */
export function loadPlaywright(env = process.env) {
  const require = createRequire(import.meta.url);
  return require(resolvePlaywrightModule(env));
}

/**
 * Resolves the Chromium executable path from env or well-known system binaries.
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | undefined}
 */
export function resolveChromiumExecutablePath(env = process.env) {
  return (
    env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    SYSTEM_CHROMIUM_PATHS.find((candidate) => existsSync(candidate))
  );
}

/**
 * Launches headless Chromium using the resolved Playwright runtime and binary.
 * @param {{ env?: Record<string, string | undefined>, launchOptions?: Record<string, unknown> }} [options]
 */
export async function launchDownloadBrowser({ env = process.env, launchOptions = {} } = {}) {
  const { chromium } = loadPlaywright(env);
  return chromium.launch({
    headless: true,
    executablePath: resolveChromiumExecutablePath(env),
    ...launchOptions,
  });
}

/**
 * Polls `${origin}/download` until it responds with an OK status.
 * @param {string} origin
 * @param {{ maxAttempts?: number, intervalMs?: number, timeoutMs?: number, errorMessage?: string, fetchImpl?: typeof fetch }} [options]
 */
export async function waitForDownloadPageReady(
  origin,
  {
    maxAttempts = 45,
    intervalMs = 1000,
    timeoutMs = 25000,
    errorMessage = "Download page did not start",
    fetchImpl = fetch,
  } = {},
) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetchImpl(`${origin}/download`, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      await response.body?.cancel();
      if (response.ok) return;
    } catch {}
    if (attempt === maxAttempts - 1) {
      throw new Error(errorMessage);
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

/**
 * Fetches live release metadata to map asset keys to their real byte sizes for mirror probes.
 * @param {{ apiOrigin?: string, channels?: string[], timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<Map<string, number>>}
 */
export async function loadAssetSizes({
  apiOrigin = API_ORIGIN,
  channels = ["stable", "beta"],
  timeoutMs = 10000,
  fetchImpl = fetch,
} = {}) {
  const assetSizes = new Map();
  for (const channel of channels) {
    try {
      const response = await fetchImpl(`${apiOrigin}/v1/releases/${channel}.json`, {
        signal: AbortSignal.timeout(timeoutMs),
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
  return assetSizes;
}

/**
 * Computes the HTTP 206 Content-Range header and payload length for a mirror range probe.
 * @param {string} url
 * @param {Map<string, number>} [assetSizes]
 */
export function buildMirrorProbeRange(url, assetSizes = new Map()) {
  const filesIndex = url.indexOf("/files/");
  const assetKey = filesIndex >= 0 ? url.slice(filesIndex + 1) : "";
  const totalSize = assetSizes.get(assetKey) ?? DEFAULT_PROBE_ASSET_SIZE;
  const last = Math.min(PROBE_OFFSET + PROBE_BYTES - 1, totalSize - 1);
  const expectedBytes = last - PROBE_OFFSET + 1;
  return {
    assetKey,
    totalSize,
    contentRange: `bytes ${PROBE_OFFSET}-${last}/${totalSize}`,
    expectedBytes,
  };
}

/**
 * Installs deterministic mirror probe route mocks backed by real asset sizes.
 * @param {import("playwright").Page} page
 * @param {{ winner?: "official" | "edge", assetSizes?: Map<string, number>, apiOrigin?: string, edgeOrigin?: string }} [options]
 */
export async function installMirrorProbeMocks(
  page,
  {
    winner = "official",
    assetSizes = new Map(),
    apiOrigin = API_ORIGIN,
    edgeOrigin = EDGE_ORIGIN,
  } = {},
) {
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
        const { contentRange, expectedBytes } = buildMirrorProbeRange(
          route.request().url(),
          assetSizes,
        );
        const body =
          expectedBytes === PROBE_BODY.byteLength ? PROBE_BODY : Buffer.alloc(expectedBytes);
        await route.fulfill({
          status: 206,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Range": contentRange,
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

  await page.route(`${apiOrigin}/files/**`, (route) => handleProbe(route, winner === "official"));
  await page.route(`${edgeOrigin}/**`, (route) => handleProbe(route, winner === "edge"));
}

/**
 * Switches the active site language via the responsive header controls.
 * @param {import("playwright").Page} page
 * @param {string} locale
 * @param {{ width?: number, waitForNetworkIdle?: boolean }} [options]
 */
export async function switchDownloadLocale(
  page,
  locale,
  { width, waitForNetworkIdle = false } = {},
) {
  const header = page.locator("header.tb-header");
  const htmlLang = locale === "zh" ? "zh-CN" : locale;
  const desktopLocale = header.locator(".tb-header-row > .tb-language .tb-locale");
  const useDesktop = width !== undefined ? width >= 1200 : await desktopLocale.isVisible();

  if (useDesktop) {
    await desktopLocale.locator(`button[lang="${htmlLang}"]`).click();
  } else {
    await header.locator(".tb-menu > summary").click();
    await header.locator(`.tb-menu-panel .tb-locale button[lang="${htmlLang}"]`).click();
    await header.locator(".tb-menu > summary").click();
  }

  await page.waitForFunction((expected) => document.documentElement.lang === expected, htmlLang);
  if (waitForNetworkIdle) {
    await page.waitForLoadState("networkidle");
  }
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Verifies baseline layout invariants shared by /download multilingual checks.
 * @param {import("playwright").Page} page
 */
export async function assertBasicDownloadLayout(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const keys = await page
    .locator("[data-asset-key]")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-asset-key")));
  assert.equal(new Set(keys).size, keys.length, "Every data-asset-key on the page must be unique");
}

/**
 * Iterates across the standard download locales, asserting baseline layout on each locale.
 * @param {import("playwright").Page} page
 * @param {{ width?: number, locales?: string[], waitForNetworkIdle?: boolean, assertBasicLayout?: boolean, onLocale?: (locale: string) => Promise<void> }} [options]
 */
export async function runDownloadLocaleChecks(
  page,
  {
    width,
    locales = DOWNLOAD_LOCALES,
    waitForNetworkIdle = false,
    assertBasicLayout = true,
    onLocale,
  } = {},
) {
  for (const locale of locales) {
    await switchDownloadLocale(page, locale, { width, waitForNetworkIdle });
    if (assertBasicLayout) {
      await assertBasicDownloadLayout(page);
    }
    if (onLocale) {
      await onLocale(locale);
    }
  }
}
