import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { mkdir, writeFile } from "node:fs/promises";
import { validateUpdateDocument } from "../src/lib/releases/client.mjs";
import {
  selectReleaseCompatibility,
  selectReleaseNotes,
} from "../src/lib/releases/release-details.mjs";
import { loadUpdateDocumentResilient } from "../src/lib/releases/resilient.mjs";
import {
  API_ORIGIN,
  DEFAULT_ORIGIN,
  DOWNLOAD_VIEWPORT_WIDTHS,
  ROUTE_CACHE_STORAGE_KEY,
  installMirrorProbeMocks,
  launchDownloadBrowser,
  loadAssetSizes,
  runDownloadLocaleChecks,
  waitForDownloadPageReady,
} from "./download-playwright-helper.mjs";

const origin = process.env.SITE_ORIGIN || DEFAULT_ORIGIN;
const api = API_ORIGIN;
const dir = "artifacts/downloads";
const liveOnly = Boolean(process.env.DOWNLOAD_LIVE_ONLY);

await mkdir(dir, { recursive: true });
const report = [];

await waitForDownloadPageReady(origin);

const stableResponse = await fetch(`${api}/v1/releases/stable.json`, {
  signal: AbortSignal.timeout(25000),
});
const isApiAvailable = stableResponse.status === 200;
let stable = null;
if (isApiAvailable) {
  stable = validateUpdateDocument(await stableResponse.json(), "stable");
  assert.equal(stable.status, "ready");
  report.push({
    test: "live-api",
    version: stable.release.version,
    buildNumber: stable.release.buildNumber,
    sources: stable.release.assets[0].sources.map((s) => s.id),
  });
} else {
  assert.equal(
    stableResponse.status,
    503,
    "The new API must be public and working or 503 unavailable",
  );
  const body = await stableResponse.json();
  assert.equal(body.status, "unavailable");
  report.push({
    test: "live-api-unavailable",
    code: body.error?.code,
  });
}

for (const channel of ["stable", "beta", "nightly"]) {
  const r = await fetch(`${origin}/api/v1/releases/${channel}.json`, { redirect: "manual" });
  assert.equal(r.status, 308);
  assert.equal(r.headers.get("location"), `${api}/v1/releases/${channel}.json`);
}
assert.equal((await fetch(`${origin}/download/update-api.md`)).status, 200);

const assetSizes = liveOnly ? new Map() : await loadAssetSizes();
const browser = await launchDownloadBrowser();

try {
  for (const width of DOWNLOAD_VIEWPORT_WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    const clientReleaseApiRequests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (req) => {
      if (req.url().startsWith(`${api}/v1/releases/`)) {
        clientReleaseApiRequests.push(req.url());
      }
    });

    if (!liveOnly) {
      await installMirrorProbeMocks(page, { winner: "official", assetSizes });
    }

    await page.goto(`${origin}/download`, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    await page.locator("article").first().waitFor({ timeout: 30000 });
    const header = page.locator("header.tb-header");

    if (!liveOnly && isApiAvailable && stable) {
      const primaryLink = page.locator("article a[aria-label]").first();
      const href = await primaryLink.getAttribute("href");
      if (href?.startsWith(`${api}/`)) {
        await page.waitForFunction(
          (storageKey) => {
            try {
              return (
                JSON.parse(window.localStorage.getItem(storageKey) || "null")?.route === "official"
              );
            } catch {
              return false;
            }
          },
          ROUTE_CACHE_STORAGE_KEY,
          { timeout: 10000 },
        );
        assert.equal(await primaryLink.getAttribute("data-auto-source"), "official");
        assert.match(
          await primaryLink.getAttribute("href"),
          /^https:\/\/api\.turboism\.dev\/files\//,
        );
        const portableLink = page.locator("[data-portable-section] a").first();
        if ((await portableLink.count()) > 0) {
          assert.equal(await portableLink.getAttribute("data-auto-source"), "official");
          assert.match(
            await portableLink.getAttribute("href"),
            /^https:\/\/api\.turboism\.dev\/files\//,
          );
        }
        report.push({
          test: "real-asset-mirror-probe",
          width,
          winner: "official",
          passed: true,
        });
      }
    }

    await runDownloadLocaleChecks(page, {
      width,
      waitForNetworkIdle: true,
      onLocale: async (locale) => {
        assert.equal(await page.locator("main h1").count(), 1);
        assert.equal(await page.locator("article").count(), 1);
        assert.equal(
          await page.locator("[data-channel=stable]").getAttribute("aria-pressed"),
          "true",
        );

        // Verify no Lite wording
        assert.doesNotMatch(await page.locator("main").textContent(), /\bLite\b/);

        if (isApiAvailable && stable) {
          const expectedNotes = selectReleaseNotes(stable.release, locale);
          if (expectedNotes.text) {
            assert.equal(
              await page.locator("[data-notes-language]").getAttribute("data-notes-language"),
              expectedNotes.language,
            );
            const expectedHtml = renderToStaticMarkup(
              createElement(
                Markdown,
                {
                  remarkPlugins: [remarkGfm],
                  skipHtml: true,
                  components: { h1: "h3", h2: "h3" },
                },
                expectedNotes.text,
              ),
            );
            const renderedNotes = await page
              .locator("[data-notes-language]")
              .evaluate((node, html) => {
                const reference = document.createElement("div");
                reference.innerHTML = html;
                const structure = (element) => ({
                  text: element.textContent,
                  headings: element.querySelectorAll("h3,h4,h5,h6").length,
                  items: element.querySelectorAll("li").length,
                  code: element.querySelectorAll("code").length,
                  links: [...element.querySelectorAll("a")].map((link) =>
                    link.getAttribute("href"),
                  ),
                });
                return { actual: structure(node), expected: structure(reference) };
              }, expectedHtml);
            assert.deepEqual(renderedNotes.actual, renderedNotes.expected);
          }
          assert.equal(
            await page.locator("[data-notes-fallback]").count(),
            expectedNotes.fallback ? 1 : 0,
          );
          assert.equal(
            await page.locator("[data-compatibility-link]").getAttribute("href"),
            selectReleaseCompatibility(stable.release, locale).matrixUrl,
          );
        }

        assert.equal(await header.locator('a[href*="chat.turboism.dev"]').count(), 0);
        assert.equal(
          await header.locator("nav").first().locator("[aria-current=page]").getAttribute("href"),
          "https://turboism.dev/download",
        );
        assert.match(
          await page.locator("main h1").evaluate((n) => getComputedStyle(n).fontFamily),
          /Tinos|Noto/i,
        );

        if (isApiAvailable && stable) {
          report.push({
            test: "live-layout",
            locale,
            width,
            version: stable.release.version,
            passed: true,
          });
        }
        await page.screenshot({ path: `${dir}/live-${locale}-${width}.png`, fullPage: true });
      },
    });

    await page.locator("[data-channel=beta]").click();
    await page.waitForFunction(
      () =>
        window.location.search.includes("channel=beta") &&
        document.querySelector("[data-active-channel]")?.getAttribute("data-active-channel") ===
          "beta" &&
        document.querySelector("[aria-busy]")?.getAttribute("aria-busy") === "false",
    );
    assert.equal(await page.locator("[data-channel=beta]").getAttribute("aria-pressed"), "true");
    const beta = await loadUpdateDocumentResilient("beta");
    if (beta.status === "not_published") {
      await page.locator("[data-release-status=not_published]").waitFor();
    } else if (beta.status === "unavailable") {
      await page.locator("[data-release-status=unavailable]").waitFor();
    }

    assert.equal(await page.locator("[data-channel=nightly]").count(), 0);

    await page.locator("[data-channel=stable]").click();
    await page.waitForFunction(
      () =>
        !window.location.search.includes("channel=beta") &&
        document.querySelector("[data-active-channel]")?.getAttribute("data-active-channel") ===
          "stable" &&
        document.querySelector("[aria-busy]")?.getAttribute("aria-busy") === "false",
    );
    await page.locator("article").first().waitFor();

    assert.deepEqual(
      clientReleaseApiRequests,
      [],
      "Browser must not directly fetch /v1/releases/*.json during App Router navigation",
    );
    assert.deepEqual(errors, []);
    await context.close();
  }

  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${origin}/download`, { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("article").count(), 1);
  assert.equal(await page.locator("header.tb-header").count(), 1);
  await context.close();
  report.push({ test: "server-rendered-downloads-without-javascript", passed: true });
} finally {
  await browser.close();
  await writeFile(`${dir}/report.json`, JSON.stringify(report, null, 2));
}

console.log(
  "Verified live release API, download navigation, eight multilingual layouts and channel behavior.",
);
