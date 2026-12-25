import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import type { UpdateDocument } from "../src/lib/releases/client.mjs";
import {
  compactReleaseHistoryForLocale,
  stripReleaseHistoryNotes,
} from "../src/lib/releases/history.mjs";
import { compactUpdateDocumentForLocale } from "../src/lib/releases/release-details.mjs";

const SRC_ROOT = fileURLToPath(new URL("../src", import.meta.url));

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry)) {
      results.push(fullPath);
    }
  }
  return results;
}

function buildMultiLocaleUpdateDocument(): Extract<UpdateDocument, { status: "ready" }> {
  const rev = "a".repeat(40);
  const hash = "b".repeat(64);
  const tag = "v0.72.0";
  const version = "0.72.0";
  const enBlock = "- Improved rendering pipeline stability across Cubism Editor sessions.\n".repeat(
    40,
  );
  const zhBlock = "- 优化了 Cubism Editor 会话中的渲染管线稳定性与内存占用。\n".repeat(40);
  const jaBlock = "- Cubism Editor セッション全体の描画パイプライン安定性を改善しました。\n".repeat(
    40,
  );
  const koBlock = "- Cubism Editor 세션 전반의 렌더링 파이프라인 안정성을 개선했습니다.\n".repeat(
    40,
  );
  return {
    schemaVersion: 1,
    channel: "stable",
    status: "ready",
    updatedAt: "2026-10-01T12:00:00Z",
    metadataUrl: "https://api.turboism.dev/v1/releases/stable.json",
    release: {
      version,
      tag,
      channel: "stable",
      buildNumber: 10800,
      sourceRevision: rev,
      publishedAt: "2026-10-01T12:00:00Z",
      githubReleaseUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      changelogUrl: `https://github.com/turboism/Turboism/releases/tag/${tag}`,
      notes: `### Release ${version}\n\n${enBlock}`,
      notesByLanguage: {
        en: `### Release ${version}\n\n${enBlock}`,
        zh: `### 版本 ${version}\n\n${zhBlock}`,
        ja: `### リリース ${version}\n\n${jaBlock}`,
        ko: `### 릴리스 ${version}\n\n${koBlock}`,
      },
      notesCompareUrl: `https://github.com/turboism/Turboism/compare/${"c".repeat(40)}...${rev}`,
      compatibility: null,
      assets: [
        {
          name: `TurboismInstaller-${version}.exe`,
          key: `files/${hash}/TurboismInstaller-${version}.exe`,
          url: `https://api.turboism.dev/files/${hash}/TurboismInstaller-${version}.exe`,
          size: 24_000_000,
          sha256: hash,
          mediaType: "application/octet-stream",
          kind: "windows-installer",
          variant: null,
          platform: "windows",
          architecture: null,
          sources: [
            {
              id: "official",
              url: `https://api.turboism.dev/files/${hash}/TurboismInstaller-${version}.exe`,
            },
          ],
          checksum: {
            name: `TurboismInstaller-${version}.exe.sha256`,
            key: `files/${hash}/TurboismInstaller-${version}.exe.sha256`,
            url: `https://api.turboism.dev/files/${hash}/TurboismInstaller-${version}.exe.sha256`,
            size: 98,
            sha256: hash,
            mediaType: "text/plain",
          },
        },
      ],
    },
  };
}

test("no 'use client' module imports react-markdown, remark-gfm, or ReleaseNotes", () => {
  const files = collectSourceFiles(SRC_ROOT);
  const clientFiles = files.filter((filePath) => {
    const content = readFileSync(filePath, "utf8");
    return /^\s*['"]use client['"]\s*;?/m.test(content);
  });

  assert.ok(clientFiles.length > 0, "Expected at least one client component in src/");

  for (const filePath of clientFiles) {
    const content = readFileSync(filePath, "utf8");
    assert.doesNotMatch(
      content,
      /react-markdown/,
      `Client module ${filePath} must not reference react-markdown`,
    );
    assert.doesNotMatch(
      content,
      /remark-gfm/,
      `Client module ${filePath} must not reference remark-gfm`,
    );
    assert.doesNotMatch(
      content,
      /from\s+['"](?:\.\/|@\/components\/)release-notes['"]/,
      `Client module ${filePath} must not import ReleaseNotes`,
    );
  }
});

test("/download and /changelog routes pre-render ReleaseNotes on the server and isolate client navigation", () => {
  const releaseNotesSource = readFileSync(
    new URL("../src/components/release-notes.tsx", import.meta.url),
    "utf8",
  );
  const downloadRoute = readFileSync(
    new URL("../src/app/download/page.tsx", import.meta.url),
    "utf8",
  );
  const downloadView = readFileSync(
    new URL("../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  const changelogRoute = readFileSync(
    new URL("../src/app/changelog/page.tsx", import.meta.url),
    "utf8",
  );
  const changelogView = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );

  // ReleaseNotes stays strictly server-side
  assert.doesNotMatch(releaseNotesSource, /^['"]use client['"]/m);

  // /download Server Component resolves locale, compacts UpdateDocument, and pre-renders ReleaseNotes
  assert.doesNotMatch(downloadRoute, /^['"]use client['"]/m);
  assert.match(downloadRoute, /resolveRequestLocale\(\)/);
  assert.match(downloadRoute, /compactUpdateDocumentForLocale\(/);
  assert.match(downloadRoute, /<ReleaseNotes\b/);

  // DownloadPageView uses App Router navigation and receives pre-rendered releaseNotes slot
  assert.match(downloadView, /^['"]use client['"]/m);
  assert.match(downloadView, /useRouter/);
  assert.match(downloadView, /useTransition/);
  assert.match(downloadView, /router\.push\(/);
  assert.match(downloadView, /router\.refresh\(/);
  assert.doesNotMatch(downloadView, /window\.history\.pushState/);
  assert.doesNotMatch(downloadView, /popstate/);
  assert.doesNotMatch(downloadView, /loadUpdateDocumentResilient/);

  // /changelog Server Component pre-renders ReleaseNotes and strips raw markdown from client props
  assert.doesNotMatch(changelogRoute, /^['"]use client['"]/m);
  assert.match(changelogRoute, /resolveRequestLocale\(\)/);
  assert.match(changelogRoute, /compactReleaseHistoryForLocale\(/);
  assert.match(changelogRoute, /stripReleaseHistoryNotes\(/);
  assert.match(changelogRoute, /<ReleaseNotes\b/);

  // ChangelogPageView renders pre-rendered slots without importing ReleaseNotes
  assert.match(changelogView, /^['"]use client['"]/m);
  assert.match(changelogView, /renderedNotesByTag/);
  assert.doesNotMatch(changelogView, /<ReleaseNotes\b/);
});

test("compactUpdateDocumentForLocale strips multi-locale notes and cuts /download RSC payload by >70%", () => {
  const fullDoc = buildMultiLocaleUpdateDocument();
  const fullBytes = Buffer.byteLength(JSON.stringify(fullDoc), "utf8");

  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const { document, notes } = compactUpdateDocumentForLocale(fullDoc, locale);
    assert.equal(document.status, "ready");
    if (document.status !== "ready") throw new Error("expected ready");

    assert.equal(document.release.notes, "");
    assert.equal("notesByLanguage" in document.release, false);
    assert.equal(document.release.version, fullDoc.release.version);
    assert.equal(document.release.notesCompareUrl, fullDoc.release.notesCompareUrl);
    assert.equal(document.release.assets.length, 1);

    assert.ok(notes);
    assert.equal(notes.language, locale);
    assert.equal(notes.fallback, false);
    assert.equal(notes.hasNotes, true);
    assert.equal(notes.text, fullDoc.release.notesByLanguage?.[locale]);

    const compactedBytes = Buffer.byteLength(JSON.stringify(document), "utf8");
    const reductionPct = ((fullBytes - compactedBytes) / fullBytes) * 100;
    assert.ok(
      reductionPct > 70,
      `Expected >70% /download UpdateDocument payload reduction for ${locale}, got ${reductionPct.toFixed(1)}% (${fullBytes} -> ${compactedBytes} bytes)`,
    );
  }

  // Fallback when requested locale is missing
  const enOnlyDoc: UpdateDocument = {
    ...fullDoc,
    release: {
      ...fullDoc.release,
      notes: "English fallback body",
      notesByLanguage: undefined,
    },
  };
  const fallbackResult = compactUpdateDocumentForLocale(enOnlyDoc, "ja");
  assert.deepEqual(fallbackResult.notes, {
    text: "English fallback body",
    language: "en",
    fallback: true,
    hasNotes: true,
  });
  assert.equal(
    fallbackResult.document.status === "ready" ? fallbackResult.document.release.notes : null,
    "",
  );

  // Empty notes preserve hasNotes: false
  const emptyNotesDoc: UpdateDocument = {
    ...fullDoc,
    release: {
      ...fullDoc.release,
      notes: "",
      notesByLanguage: undefined,
    },
  };
  assert.deepEqual(compactUpdateDocumentForLocale(emptyNotesDoc, "en").notes, {
    text: "",
    language: "en",
    fallback: false,
    hasNotes: false,
  });

  // Non-ready documents pass through unchanged with notes: null
  const unavailableDoc: UpdateDocument = {
    schemaVersion: 1,
    channel: "beta",
    status: "unavailable",
    metadataUrl: "https://api.turboism.dev/v1/releases/beta.json",
    release: null,
    error: { code: "SYNC_UNAVAILABLE", retryAfterSeconds: 60 },
  };
  const nonReady = compactUpdateDocumentForLocale(unavailableDoc, "zh");
  assert.strictEqual(nonReady.document, unavailableDoc);
  assert.equal(nonReady.notes, null);
});

test("stripReleaseHistoryNotes removes raw notes and notesByLanguage after server pre-rendering", () => {
  const history = {
    status: "ready" as const,
    fetchedAt: "2026-10-01T12:00:00Z",
    releases: [
      {
        version: "0.72.0",
        tag: "v0.72.0",
        channel: "stable" as const,
        name: "Turboism 0.72.0",
        publishedAt: "2026-10-01T12:00:00Z",
        buildNumber: 10800,
        sourceRevision: "a".repeat(40),
        githubReleaseUrl: "https://github.com/turboism/Turboism/releases/tag/v0.72.0",
        notes: "",
        notesByLanguage: {
          en: "English notes",
          zh: "中文说明",
          ja: "日本語",
          ko: "한국어",
        },
        compatibility: null,
        installer: null,
        portable: null,
      },
    ],
  };

  const compacted = compactReleaseHistoryForLocale(history, "zh");
  const stripped = stripReleaseHistoryNotes(compacted);
  assert.equal(stripped.status, "ready");
  assert.equal(stripped.releases.length, 1);
  assert.equal(stripped.releases[0].notes, "");
  assert.equal("notesByLanguage" in stripped.releases[0], false);
  assert.equal(stripped.releases[0].tag, "v0.72.0");

  const unavailable = { status: "unavailable" as const, releases: [], fetchedAt: "" };
  assert.strictEqual(stripReleaseHistoryNotes(unavailable), unavailable);
});
