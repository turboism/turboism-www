/** Isolated UI QA. This does NOT assert that the public release API is available. */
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
const PROBE_CONTENT_RANGE = "bytes 1-262144/1234567";
const PROBE_BODY = Buffer.alloc(262144);
await mkdir(dir, { recursive: true });
await mkdir("artifacts", { recursive: true });
const report = {
  scope:
    "Offline UI and browser-only fixtures; validates standard packages and rejects retired shapes",
  checks: [],
};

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

for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(origin + "/download", { signal: AbortSignal.timeout(25000) });
    if (r.ok) break;
  } catch {}
  if (i === 59) throw new Error("Page did not start");
  await new Promise((r) => setTimeout(r, 1000));
}

function newFixture(channel = "beta") {
  const version = channel === "beta" ? "0.67.0-beta.3" : "1.0.0";
  const tag = "v" + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [`TurboismInstaller-${version}.exe`, `turboism-${version}.zip`];
  const kinds = ["windows-installer", "full"];
  const variants = [null, null];
  const a = (name) => ({
    name,
    key: `files/${"b".repeat(64)}/${name}`,
    url: root + name,
    size: 1234567,
    sha256: "b".repeat(64),
    mediaType: name.endsWith(".zip") ? "application/zip" : "application/octet-stream",
  });
  const compatibility = {
    cubismEditor: {
      versions: [
        "5.0.00",
        "5.0.01",
        "5.0.02",
        "5.0.03",
        "5.0.04",
        "5.0.05",
        "5.0.06",
        "5.1.00",
        "5.1.01",
        "5.1.02",
        "5.1.03",
        "5.2.00",
        "5.2.01",
        "5.2.02",
        "5.2.03",
        "5.3.00",
        "5.3.01",
        "5.3.02",
        "5.3.03",
        "5.3.04",
      ],
      ranges: [{ from: "5.0.00", to: "5.3.04" }],
    },
    platforms: ["windows-x64"],
    matrixUrl: "https://turboism.dev/docs/use/compatibility",
  };
  return {
    schemaVersion: 1,
    channel,
    status: "ready",
    updatedAt: "2026-09-09T00:00:00Z",
    release: {
      version,
      tag,
      channel,
      buildNumber: 10427,
      sourceRevision: "a".repeat(40),
      publishedAt: "2026-09-09T00:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Browser-only fixture. Not a published release.",
      notesByLanguage: {
        en: "English release notes",
        zh: "中文更新说明",
        ja: "日本語の更新内容",
        ko: "한국어 변경 사항: 업데이트 알림을 추가했습니다.",
      },
      compatibility,
      assets: names.map((name, i) => ({
        ...a(name),
        kind: kinds[i],
        variant: variants[i],
        sources: [
          { id: "official", url: api + "/" + a(name).key },
          { id: "github", url: root + name },
        ],
        checksum: { ...a(name + ".sha256"), url: api + "/" + a(name + ".sha256").key },
      })),
    },
  };
}

function legacyFixture(channel = "stable") {
  const version = channel === "beta" ? "0.67.0-beta.2" : "0.44.0";
  const tag = "v" + version;
  const root = `https://github.com/turboism/Turboism/releases/download/${tag}/`;
  const names = [
    `TurboismInstaller-${version}.exe`,
    `TurboismInstaller-${version}.jar`,
    `turboism-${version}-full.zip`,
    `turboism-${version}-lite.zip`,
  ];
  const kinds = ["windows-installer", "java-installer", "full", "lite"];
  const variants = [null, null, "full", "thin"];
  const a = (name) => ({
    name,
    key: `files/${"c".repeat(64)}/${name}`,
    url: root + name,
    size: 2345678,
    sha256: "c".repeat(64),
    mediaType: name.endsWith(".zip") ? "application/zip" : "application/octet-stream",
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
      buildNumber: null,
      sourceRevision: "c".repeat(40),
      publishedAt: "2026-09-01T00:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: "Legacy release notes",
      notesByLanguage: {
        en: "Legacy English notes",
        zh: "旧版中文更新说明",
        ja: "旧版日本語の更新内容",
        ko: "구버전 한국어 변경 사항",
      },
      compatibility: null,
      assets: names.map((name, i) => ({
        ...a(name),
        kind: kinds[i],
        variant: variants[i],
        sources: [
          { id: "official", url: api + "/" + a(name).key },
          { id: "github", url: root + name },
        ],
        checksum: { ...a(name + ".sha256"), url: api + "/" + a(name + ".sha256").key },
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

    await installMirrorProbeMocks(page, "official");
    await page.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    const header = page.locator("header.tb-header");
    await header.waitFor();
    assert.equal(await page.locator("main h1").count(), 1);
    report.checks.push({
      test: "server-rendered-page",
      width,
      actualState: (await page.locator("[data-release-status]").count())
        ? await page.locator("[data-release-status]").getAttribute("data-release-status")
        : "ready",
    });

    let mode = "new-shape";
    await page.route("**" + "/repos/turboism/Turboism/releases*", async (route) => {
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
    await page.route(api + "/v1/releases/*.json", async (route) => {
      const channel = route.request().url().endsWith("beta.json") ? "beta" : "stable";
      if (mode === "race" && channel === "beta") await new Promise((r) => setTimeout(r, 500));
      let body;
      if (mode === "empty") {
        body = {
          schemaVersion: 1,
          channel,
          status: "not_published",
          updatedAt: "2026-09-09T00:00:00Z",
          release: null,
        };
      } else if (mode === "error") {
        body = {
          schemaVersion: 1,
          channel,
          status: "unavailable",
          release: null,
          error: { code: "SYNC_UNAVAILABLE" },
        };
      } else if (mode === "legacy-shape") {
        body = legacyFixture(channel);
      } else {
        body = newFixture(channel);
        if (mode === "markdown") {
          for (const locale of ["en", "zh", "ja", "ko"]) {
            body.release.notesByLanguage[locale] = `### Changes

- **Fixed** \`apiVersion\`

| Format | Included |
| --- | --- |
| ZIP | GraalJS |

\`\`\`js
const ready = true;
\`\`\`

[Details](https://github.com/turboism/Turboism)

<script>alert(1)</script>`;
          }
        }
        if (mode === "legacy-notes") {
          delete body.release.notesByLanguage.ko;
          body.release.compatibility = null;
        }
      }
      try {
        await route.fulfill({
          status: mode === "error" ? 503 : 200,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify(body),
        });
      } catch {}
    });

    // Test new release shape (beta channel)
    await page.locator("[data-channel=beta]").click();
    await page.locator("article").first().waitFor();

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

      assert.equal(await page.locator("article").count(), 1);
      assert.equal(await page.locator("[data-variant-toggle]").count(), 0);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );

      // Verify that every data-asset-key on the page is unique
      const keys = await page
        .locator("[data-asset-key]")
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-asset-key")));
      assert.equal(
        new Set(keys).size,
        keys.length,
        "Every data-asset-key on the page must be unique",
      );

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

      // Wait for release details to render after the language preference changes.
      await page.locator(`[data-notes-language=${locale}]`).waitFor();

      // Verify notes and compatibility
      assert.equal(
        await page.locator("[data-notes-language]").getAttribute("data-notes-language"),
        locale,
      );
      assert.equal(
        await page.locator("[data-notes-language]").textContent(),
        newFixture("beta").release.notesByLanguage[locale],
      );
      assert.equal(await page.locator("[data-notes-fallback]").count(), 0);

      const expectedCompat = {
        en: "Supports Cubism Editor 5.0.00–5.3.04 · Windows x64",
        zh: "支持 Cubism Editor 5.0.00–5.3.04 · Windows x64",
        ja: "Cubism Editor 5.0.00–5.3.04 対応 · Windows x64",
        ko: "Cubism Editor 5.0.00–5.3.04 지원 · Windows x64",
      }[locale];
      assert.equal(
        await page
          .locator("[data-release-compatibility]")
          .getAttribute("data-release-compatibility"),
        "ready",
      );
      assert.equal(
        await page.locator("[data-compatibility-summary]").textContent(),
        expectedCompat,
      );
      assert.equal(
        await page.locator("[data-compatibility-link]").getAttribute("href"),
        "https://turboism.dev/docs/use/compatibility",
      );

      // Screenshots for new-shape fixture
      await page.screenshot({ path: `${dir}/fixture-${locale}-${width}.png`, fullPage: true });
      if (width === 1440 && (locale === "zh" || locale === "en")) {
        await page.screenshot({ path: `artifacts/download-${locale}.png`, fullPage: true });
      }
      report.checks.push({ test: "new-fixture-layout", width, locale, passed: true });
    }

    // Default download links point to official direct files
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
    assert.equal(
      await page.locator("article a[aria-label]").first().getAttribute("data-auto-source"),
      "official",
    );
    assert.match(
      await page.locator("article a[aria-label]").first().getAttribute("href"),
      /^https:\/\/api\.turboism\.dev\/files\//,
    );
    assert.equal(
      await page.locator("[data-portable-section] a").first().getAttribute("data-auto-source"),
      "official",
    );
    assert.match(
      await page.locator("[data-portable-section] a").first().getAttribute("href"),
      /^https:\/\/api\.turboism\.dev\/files\//,
    );
    assert.ok((await page.locator("article").first().textContent()).includes("b".repeat(64)));

    mode = "markdown";
    await page.locator("[data-channel=beta]").click();
    const markdown = page.locator("[data-notes-language]");
    await markdown.locator("h3").waitFor();
    assert.equal(await markdown.locator("h3").textContent(), "Changes");
    assert.equal(await markdown.locator("li strong").textContent(), "Fixed");
    assert.equal(await markdown.locator("table td").last().textContent(), "GraalJS");
    assert.match(await markdown.locator("pre code").textContent(), /const ready = true/);
    assert.equal(
      await markdown.locator("a").getAttribute("href"),
      "https://github.com/turboism/Turboism",
    );
    assert.equal(await markdown.locator("script").count(), 0);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    await page.screenshot({ path: `${dir}/markdown-${width}.png`, fullPage: true });
    report.checks.push({ test: "markdown-rendering", width, passed: true });

    // Retired formats must fail closed rather than expose alternate package variants.
    mode = "legacy-shape";
    await page.locator("[data-channel=beta]").click();
    await page.locator("[data-release-status=unavailable]").waitFor();
    assert.equal(await page.locator("article").count(), 0);
    report.checks.push({ test: "retired-format-rejected", width, passed: true });

    // Notes fallback test (in Korean locale where Korean notes are deleted)
    mode = "legacy-notes";
    await page.locator("[data-channel=beta]").click();
    await page.locator("[data-notes-fallback]").waitFor();
    assert.equal(
      await page.locator("[data-notes-language]").getAttribute("data-notes-language"),
      "en",
    );
    assert.equal(
      await page.locator("[data-notes-language]").textContent(),
      "English release notes",
    );
    assert.match(await page.locator("[data-notes-fallback]").textContent(), /한국어/);
    assert.equal(
      await page.locator("[data-release-compatibility]").getAttribute("data-release-compatibility"),
      "fallback",
    );
    assert.equal(
      await page.locator("[data-compatibility-link]").getAttribute("href"),
      "/docs/ko/use/compatibility",
    );
    assert.equal(
      await page.locator('a[href="/docs/ko/beta/use/overview"]').count(),
      1,
      "Korean Beta UI must link to the localized Beta overview documentation",
    );
    report.checks.push({ test: "legacy-notes-and-fallback", width, passed: true });

    // Offline empty and error states
    mode = "empty";
    await page.locator("[data-channel=beta]").click();
    await page.locator("[data-release-status=not_published]").waitFor();
    assert.equal(await page.locator("article").count(), 0);

    mode = "error";
    await page.locator("[data-channel=beta]").click();
    await page.locator("[data-release-status=unavailable]").waitFor();
    assert.equal(await page.locator("article").count(), 0);

    mode = "race";
    await page.locator("[data-channel=beta]").click();
    await page.locator("[data-channel=stable]").click();
    await page.locator("article").first().waitFor();
    await page.waitForTimeout(700);
    assert.ok(!(await page.locator("main").textContent()).includes("0.67.0-beta.3"));

    assert.deepEqual(errors, []);
    report.checks.push({ test: "fixture-states-and-races", width, passed: true });
    await context.close();
  }

  // Verify edge route selection in an isolated browser context
  const edgeContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  try {
    const edgePage = await edgeContext.newPage();
    const edgeErrors = [];
    edgePage.on("pageerror", (e) => edgeErrors.push(String(e)));

    await installMirrorProbeMocks(edgePage, "edge");
    await edgePage.route(api + "/v1/releases/*.json", async (route) => {
      const channel = route.request().url().endsWith("beta.json") ? "beta" : "stable";
      try {
        await route.fulfill({
          status: 200,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
          body: JSON.stringify(newFixture(channel)),
        });
      } catch {}
    });

    await edgePage.goto(origin + "/download", { waitUntil: "domcontentloaded" });
    await edgePage.waitForLoadState("networkidle");
    await edgePage.locator("[data-channel=beta]").click();
    await edgePage
      .locator('article a[aria-label][data-auto-source="edge"]')
      .first()
      .waitFor({ timeout: 10000 });
    await edgePage
      .locator('[data-portable-section] a[data-auto-source="edge"]')
      .first()
      .waitFor({ timeout: 10000 });

    assert.equal(
      await edgePage.locator("article a[aria-label]").first().getAttribute("data-auto-source"),
      "edge",
    );
    assert.match(
      await edgePage.locator("article a[aria-label]").first().getAttribute("href"),
      /^https:\/\/api\.turboism\.dev\/v1\/downloads\/start\/beta\/files\//,
    );
    assert.equal(
      await edgePage.locator("[data-portable-section] a").first().getAttribute("data-auto-source"),
      "edge",
    );
    assert.match(
      await edgePage.locator("[data-portable-section] a").first().getAttribute("href"),
      /^https:\/\/api\.turboism\.dev\/v1\/downloads\/start\/beta\/files\//,
    );
    assert.deepEqual(edgeErrors, []);
    report.checks.push({ test: "edge-route-selection", width: 1440, passed: true });
  } finally {
    await edgeContext.close();
  }
} finally {
  await browser.close();
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
}

console.log("Offline UI checks passed for standard packages and retired format rejection.");
