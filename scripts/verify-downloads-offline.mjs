/** Isolated UI QA for server-rendered /download navigation, locales, and mirror routing. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import {
  API_ORIGIN,
  DEFAULT_ORIGIN,
  DOWNLOAD_VIEWPORT_WIDTHS,
  installMirrorProbeMocks,
  launchDownloadBrowser,
  loadAssetSizes,
  runDownloadLocaleChecks,
  waitForDownloadPageReady,
} from "./download-playwright-helper.mjs";

const origin = process.env.SITE_ORIGIN || DEFAULT_ORIGIN;
const api = API_ORIGIN;
const dir = "artifacts/downloads-offline";

await mkdir(dir, { recursive: true });
await mkdir("artifacts", { recursive: true });
const report = {
  scope:
    "Server-rendered /download UI QA: validates App Router channel navigation, locales, RSC release notes, and mirror probes",
  checks: [],
};

const assetSizes = await loadAssetSizes();
await waitForDownloadPageReady(origin, {
  maxAttempts: 60,
  errorMessage: "Page did not start",
});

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

    await installMirrorProbeMocks(page, { winner: "official", assetSizes });
    await page.goto(`${origin}/download`, { waitUntil: "domcontentloaded" });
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
    await runDownloadLocaleChecks(page, {
      width,
      waitForNetworkIdle: true,
      onLocale: async (locale) => {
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

          assert.equal(await page.locator("[data-safety-note]").count(), 1);
          assert.equal(
            await page.locator("[data-safety-link]").getAttribute("href"),
            `/docs/${locale}/troubleshooting`,
          );

          const primaryCard = page.locator("article[data-asset-key]").first();
          const expectedSha = await primaryCard.getAttribute("data-asset-sha256");
          assert.match(expectedSha ?? "", /^[a-f0-9]{64}$/);
          const primaryHref = await primaryCard
            .locator("a[aria-label]")
            .first()
            .getAttribute("href");
          const integrityPanel = primaryCard.locator("details[data-asset-integrity]");
          await integrityPanel.locator("summary").click();
          const shaNode = integrityPanel.locator("[data-sha256-value]");
          await shaNode.waitFor({ state: "visible" });
          assert.equal((await shaNode.textContent())?.trim(), expectedSha);

          const checksumHref = await integrityPanel
            .locator("[data-checksum-link]")
            .getAttribute("href");
          assert.match(checksumHref ?? "", /\.sha256$/);

          if (primaryHref?.startsWith(`${api}/`)) {
            const fallbackHref = await integrityPanel
              .locator("[data-github-fallback-link]")
              .getAttribute("href");
            assert.match(
              fallbackHref ?? "",
              /^https:\/\/github\.com\/turboism\/Turboism\/releases\/download\//,
            );
          }

          const copyBtn = integrityPanel.locator("[data-copy-sha256]");
          await copyBtn.click();
          await integrityPanel
            .locator(
              '[data-copy-sha256][data-copy-state="copied"], [data-copy-sha256][data-copy-state="failed"]',
            )
            .waitFor({ timeout: 5000 });
          const copyState = await copyBtn.getAttribute("data-copy-state");
          assert.ok(
            copyState === "copied" || copyState === "failed",
            `Expected copy feedback state, got ${copyState}`,
          );

          if (locale === "en") {
            const samplePayload = Buffer.from("corrupted-local-file");
            const expectedLocalDigest = createHash("sha256").update(samplePayload).digest("hex");
            await integrityPanel.locator("[data-verify-file-input]").setInputFiles({
              name: "sample-installer.exe",
              mimeType: "application/octet-stream",
              buffer: samplePayload,
            });
            const fileResult = integrityPanel.locator('[data-file-verify-state="mismatch"]');
            await fileResult.waitFor({ state: "visible", timeout: 5000 });
            assert.equal(
              (await fileResult.locator("[data-file-actual-sha256]").textContent())?.trim(),
              expectedLocalDigest,
            );
          }

          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
            `Expanded integrity panel must not cause horizontal overflow at ${width}px (${locale})`,
          );

          await integrityPanel.locator("summary").click();
        }

        await page.screenshot({ path: `${dir}/fixture-${locale}-${width}.png`, fullPage: true });
        if (width === 1440 && (locale === "zh" || locale === "en")) {
          await page.screenshot({ path: `artifacts/download-${locale}.png`, fullPage: true });
        }
        report.checks.push({ test: "locale-layout", width, locale, passed: true });
      },
    });

    assert.deepEqual(
      clientReleaseApiRequests,
      [],
      "Browser must not directly fetch /v1/releases/*.json during App Router navigation",
    );

    // Verify client-side SHA-256 digest gate blocks saving tampered bytes and exposes GitHub bypass
    if ((await page.locator("article[data-asset-key]").count()) > 0) {
      const primaryCard = page.locator("article[data-asset-key]").first();
      const expectedSha = await primaryCard.getAttribute("data-asset-sha256");
      const primaryLink = primaryCard.locator("a[aria-label]").first();
      const primaryHref = await primaryLink.getAttribute("href");
      if (primaryHref?.startsWith(`${api}/`)) {
        const tamperedPayload = Buffer.from("tampered-download-payload");
        const tamperedDigest = createHash("sha256").update(tamperedPayload).digest("hex");
        const downloads = [];
        page.on("download", (download) => downloads.push(download));
        await page.route(`${api}/files/**`, async (route) => {
          if (route.request().headers()["range"]) {
            await route.fallback();
            return;
          }
          await route.fulfill({
            status: 200,
            headers: {
              "Content-Type": "application/octet-stream",
              "Content-Length": String(tamperedPayload.byteLength),
              "Access-Control-Allow-Origin": "*",
            },
            body: tamperedPayload,
          });
        });

        await primaryLink.click();
        const mismatchBanner = primaryCard.locator('[data-download-verify-state="mismatch"]');
        await mismatchBanner.waitFor({ state: "visible", timeout: 10000 });
        assert.equal(
          downloads.length,
          0,
          "Digest gate must not save file when downloaded bytes mismatch expected SHA-256",
        );
        assert.equal(
          (await mismatchBanner.locator("[data-verify-expected-sha256]").textContent())?.trim(),
          expectedSha,
        );
        assert.equal(
          (await mismatchBanner.locator("[data-verify-actual-sha256]").textContent())?.trim(),
          tamperedDigest,
        );
        const bypassHref = await mismatchBanner
          .locator("[data-digest-bypass-link]")
          .getAttribute("href");
        assert.match(
          bypassHref ?? "",
          /^https:\/\/github\.com\/turboism\/Turboism\/releases\/download\//,
        );
        assert.equal(
          await mismatchBanner.locator("[data-direct-fallback-link]").count(),
          0,
          "Digest mismatch banner must not expose official direct-download bypass",
        );
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `Digest mismatch banner must not cause horizontal overflow at ${width}px`,
        );
        report.checks.push({ test: "client-sha256-digest-gate", width, passed: true });
      }
    }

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

    await installMirrorProbeMocks(edgePage, { winner: "edge", assetSizes });
    await edgePage.goto(`${origin}/download`, { waitUntil: "domcontentloaded" });
    await edgePage.waitForLoadState("networkidle");

    const primaryLink = edgePage.locator("article a[aria-label]").first();
    if ((await primaryLink.count()) > 0) {
      const href = await primaryLink.getAttribute("href");
      if (href?.startsWith(`${api}/`)) {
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
  await writeFile(`${dir}/report.json`, JSON.stringify(report, null, 2));
}

console.log("Offline UI checks passed for server-rendered /download navigation and RSC notes.");
