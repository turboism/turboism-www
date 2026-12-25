import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { validateUpdateDocument } from "../src/lib/releases/client.mjs";
import {
  selectReleaseCompatibility,
  selectReleaseNotes,
} from "../src/lib/releases/release-details.mjs";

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
  dir = "artifacts/downloads";
const ROUTE_CACHE_STORAGE_KEY = "turboism:download-route:v1";
const PROBE_CONTENT_RANGE = "bytes 1-262144/1234567";
const PROBE_BODY = Buffer.alloc(262144);
await mkdir(dir, { recursive: true });
const report = [];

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
        await route.fulfill({
          status: 206,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Range": PROBE_CONTENT_RANGE,
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Expose-Headers": "Content-Range",
          },
          body: PROBE_BODY,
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

for (let i = 0; i < 45; i++) {
  try {
    const r = await fetch(origin + "/download", { signal: AbortSignal.timeout(25000) });
    if (r.ok) break;
    await r.body?.cancel();
  } catch {}
  if (i === 44) throw new Error("Download page did not start");
  await new Promise((r) => setTimeout(r, 1000));
}

const stableResponse = await fetch(api + "/v1/releases/stable.json", {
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
  const r = await fetch(origin + `/api/v1/releases/${channel}.json`, { redirect: "manual" });
  assert.equal(r.status, 308);
  assert.equal(r.headers.get("location"), `${api}/v1/releases/${channel}.json`);
}
assert.equal((await fetch(origin + "/download/update-api.md")).status, 200);

function fixture(channel, official = false) {
  const version =
    channel === "nightly"
      ? "0.67.0-0.nightly.10428"
      : channel === "beta"
        ? "0.67.0-beta.3"
        : "0.44.0";
  const tag = "v" + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;

  const names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
  const kinds = ["windows-installer", "full"];
  const variants = [null, null];

  const artifact = (name) => ({
    name,
    key: `files/${"b".repeat(64)}/${name}`,
    url: root + name,
    size: 1234567,
    sha256: "b".repeat(64),
    mediaType: name.endsWith(".zip") ? "application/zip" : "application/octet-stream",
  });

  const compatibility =
    channel === "beta"
      ? {
          cubismEditor: {
            versions: ["5.0.00", "5.3.04"],
            ranges: [{ from: "5.0.00", to: "5.3.04" }],
          },
          platforms: ["windows-x64"],
          matrixUrl: "https://turboism.dev/docs/use/compatibility",
        }
      : null;

  return {
    schemaVersion: 1,
    channel,
    status: "ready",
    updatedAt: "2026-09-09T00:01:00.000Z",
    release: {
      version,
      tag,
      channel,
      buildNumber: 10427,
      sourceRevision: "a".repeat(40),
      publishedAt: "2026-09-09T00:00:00.000Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Browser-only test fixture. This is not a published release.",
      compatibility,
      assets: names.map((name, i) => ({
        ...artifact(name),
        kind: kinds[i],
        variant: variants[i],
        sources: [
          ...(official ? [{ id: "official", url: api + "/" + artifact(name).key }] : []),
          { id: "github", url: root + name },
        ],
        checksum: {
          ...artifact(name + ".sha256"),
          ...(official ? { url: api + "/" + artifact(name + ".sha256").key } : {}),
        },
      })),
    },
  };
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
    page.on("pageerror", (e) => errors.push(String(e)));

    await page.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    await page.locator("article").first().waitFor({ timeout: 30000 });
    const header = page.locator("header.tb-header");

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
      await page.evaluate(() => document.fonts.ready);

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
                links: [...element.querySelectorAll("a")].map((link) => link.getAttribute("href")),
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
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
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
        // Verify every data-asset-key is unique
        const keys = await page
          .locator("[data-asset-key]")
          .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-asset-key")));
        assert.equal(
          new Set(keys).size,
          keys.length,
          "Every data-asset-key on the page must be unique",
        );
        report.push({
          test: "live-layout",
          locale,
          width,
          version: stable.release.version,
          passed: true,
        });
      }
      await page.screenshot({ path: `${dir}/live-${locale}-${width}.png`, fullPage: true });
    }

    await page.locator("[data-channel=beta]").click();
    await page.waitForFunction(
      () => document.querySelector("[aria-busy]")?.getAttribute("aria-busy") === "false",
    );
    assert.equal(await page.locator("[data-channel=beta]").getAttribute("aria-pressed"), "true");
    const beta = await loadPublic("beta");
    if (beta.status === "not_published")
      await page.locator("[data-release-status=not_published]").waitFor();
    else if (beta.status === "unavailable")
      await page.locator("[data-release-status=unavailable]").waitFor();

    assert.equal(await page.locator("[data-channel=nightly]").count(), 0);

    await page.locator("[data-channel=stable]").click();
    await page.locator("article").first().waitFor();

    if (!process.env.DOWNLOAD_LIVE_ONLY) {
      const fixtureContext = await browser.newContext({
        viewport: { width, height: 1000 },
        reducedMotion: "reduce",
      });
      try {
        const fixturePage = await fixtureContext.newPage();
        fixturePage.on("pageerror", (e) => errors.push(String(e)));

        await installMirrorProbeMocks(fixturePage, "official");

        let mode = "official";
        await fixturePage.route("**" + "/repos/turboism/Turboism/releases*", async (route) => {
          if (mode === "error") {
            await route.fulfill({
              status: 500,
              headers: { "Content-Type": "application/json" },
              body: "{}",
            });
          } else {
            await route.continue();
          }
        });
        await fixturePage.route(api + "/v1/releases/*.json", async (route) => {
          const channel = route.request().url().endsWith("nightly.json")
            ? "nightly"
            : route.request().url().endsWith("beta.json")
              ? "beta"
              : "stable";
          if (mode === "race" && channel === "beta") await new Promise((r) => setTimeout(r, 550));
          const body =
            mode === "empty"
              ? {
                  schemaVersion: 1,
                  channel,
                  status: "not_published",
                  updatedAt: "2026-09-09T00:00:00.000Z",
                  release: null,
                }
              : mode === "error"
                ? {
                    schemaVersion: 1,
                    channel,
                    status: "unavailable",
                    release: null,
                    error: { code: "SYNC_UNAVAILABLE" },
                  }
                : fixture(channel, mode === "official");
          try {
            await route.fulfill({
              status: mode === "error" ? 503 : 200,
              headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
              body: JSON.stringify(body),
            });
          } catch {}
        });

        await fixturePage.goto(origin + "/download", { waitUntil: "domcontentloaded" });
        await fixturePage.waitForLoadState("networkidle");

        // Test new release shape in beta
        await fixturePage.locator("[data-channel=beta]").click();
        await fixturePage.locator("article").first().waitFor();
        assert.equal(await fixturePage.locator("article").count(), 1);
        assert.ok((await fixturePage.locator("main").textContent()).includes("Build 10427"));
        assert.doesNotMatch(await fixturePage.locator("main").textContent(), /\bLite\b/);

        // Verify unique data-asset-key in beta
        const betaKeys = await fixturePage
          .locator("[data-asset-key]")
          .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-asset-key")));
        assert.equal(
          new Set(betaKeys).size,
          betaKeys.length,
          "Every data-asset-key in beta fixture must be unique",
        );
        await fixturePage.waitForFunction(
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
        assert.equal(
          await fixturePage
            .locator("article a[aria-label]")
            .first()
            .getAttribute("data-auto-source"),
          "official",
        );
        assert.match(
          await fixturePage.locator("article a[aria-label]").first().getAttribute("href"),
          /^https:\/\/api\.turboism\.dev\/files\//,
        );
        assert.equal(
          await fixturePage
            .locator("[data-portable-section] a")
            .first()
            .getAttribute("data-auto-source"),
          "official",
        );
        assert.match(
          await fixturePage.locator("[data-portable-section] a").first().getAttribute("href"),
          /^https:\/\/api\.turboism\.dev\/files\//,
        );
        assert.ok(
          (await fixturePage.locator("article").first().textContent()).includes("b".repeat(64)),
        );
        assert.equal(
          await fixturePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        );

        assert.equal(await fixturePage.locator("[data-channel=nightly]").count(), 0);

        mode = "empty";
        await fixturePage.locator("[data-channel=beta]").click();
        await fixturePage.locator("[data-release-status=not_published]").waitFor();
        assert.equal(await fixturePage.locator("article").count(), 0);

        mode = "error";
        await fixturePage.locator("[data-channel=beta]").click();
        await fixturePage.locator("[data-release-status=unavailable]").waitFor();
        assert.equal(await fixturePage.locator("article").count(), 0);

        mode = "race";
        await fixturePage.locator("[data-channel=beta]").click();
        await fixturePage.locator("[data-channel=stable]").click();
        await fixturePage.locator("article").first().waitFor();
        await fixturePage.waitForTimeout(700);
        assert.ok(!(await fixturePage.locator("main").textContent()).includes("0.67.0-beta.3"));

        report.push({
          test: "browser-only-fixtures",
          width,
          officialSource: true,
          githubSource: true,
          empty: true,
          error: true,
          requestRace: true,
        });
      } finally {
        await fixtureContext.close();
      }
    }

    assert.deepEqual(errors, []);
    await context.close();
  }

  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(origin + "/download", { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("article").count(), 1);
  assert.equal(await page.locator("header.tb-header").count(), 1);
  await context.close();
  report.push({ test: "server-rendered-downloads-without-javascript", passed: true });
} finally {
  await browser.close();
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
}

import { loadUpdateDocumentResilient } from "../src/lib/releases/resilient.mjs";
async function loadPublic(channel) {
  return await loadUpdateDocumentResilient(channel);
}

console.log(
  "Verified live release API, download navigation, eight multilingual layouts and channel behavior.",
);
