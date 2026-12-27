import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const source = readFileSync(
  new URL("../../src/components/download-copy.ts", import.meta.url),
  "utf8",
);
const code = stripTypeScriptTypes(source);
const { downloadCopy } = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

test("Chinese download page omits the introductory tagline", () => {
  assert.equal(downloadCopy.zh.intro, "");
});

test("Chinese EXE description uses the requested concise setup wording", () => {
  assert.equal(downloadCopy.zh.windowsHint, "最佳选择, 通过安装向导配置, 带有卸载入口");
});

test("all four languages describe portable ZIP with bundled plugins and omit channel-unaware GraalJS copy", () => {
  for (const lang of ["en", "zh", "ja", "ko"]) {
    assert.ok(downloadCopy[lang].portable.includes("ZIP"));
    assert.doesNotMatch(downloadCopy[lang].portableHint, /GraalJS/);
    for (const retired of ["thin", "thinVariant", "fullVariant"])
      assert.equal(downloadCopy[lang][retired], undefined);
  }
  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(page, /selectedVariant|data-variant-toggle|LegacyJavaExtra/);
});

test("all four languages replace generic installation-guide compatibility copy and provide compatibility details labels", () => {
  assert.equal(downloadCopy.en.compatibilityDetails, "Compatibility details");
  assert.equal(downloadCopy.zh.compatibilityDetails, "兼容性详情");
  assert.equal(downloadCopy.ja.compatibilityDetails, "互換性の詳細");
  assert.equal(downloadCopy.ko.compatibilityDetails, "호환성 상세");
  for (const [language, stale] of [
    ["en", "See the installation guide for supported Cubism versions"],
    ["zh", "支持的 Cubism 版本请查看安装指南"],
    ["ja", "対応する Cubism バージョンは導入ガイドをご確認ください"],
    ["ko", "지원되는 Cubism 버전은 설치 안내에서 확인하세요"],
  ]) {
    assert.notEqual(downloadCopy[language].compatibility, stale);
    assert.match(downloadCopy[language].compatibility, /Cubism Editor/);
  }
});

test("download page hides the channel label when the release status is unavailable", () => {
  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(
    page,
    /data\.status\s*!==\s*['"]unavailable['"]\s*&&\s*<p className=\{styles\.stateLabel\}>\{text\[channel\]\}<\/p>/,
  );
});

test("download page localizes eyebrows and build labels across all four languages", () => {
  assert.equal(downloadCopy.en.eyebrow, "A LITTLE MORE POSSIBILITY");
  assert.match(downloadCopy.zh.eyebrow, /[\u4e00-\u9fff]/);
  assert.match(downloadCopy.ja.eyebrow, /[\u3040-\u30ff\u4e00-\u9fff]/);
  assert.match(downloadCopy.ko.eyebrow, /[가-힣]/);
  for (const lang of ["zh", "ja", "ko"]) {
    assert.notEqual(downloadCopy[lang].eyebrow, downloadCopy.en.eyebrow);
  }

  assert.equal(downloadCopy.en.build, "Build");
  assert.equal(downloadCopy.ko.build, "빌드");
  assert.equal(downloadCopy.zh.build, "构建");
  assert.equal(downloadCopy.ja.build, "ビルド");

  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(page, /\{text\.build\}\s+\{release\.buildNumber\}/);
  assert.doesNotMatch(page, /<span>Build \{release\.buildNumber\}<\/span>/);
});

test("download page exposes SHA-256 integrity panel, checksum/fallback links, and localized SmartScreen help", () => {
  for (const lang of ["en", "zh", "ja", "ko"]) {
    assert.ok(downloadCopy[lang].safetyHelp.includes("SmartScreen"));
    assert.ok(downloadCopy[lang].integrity.includes("SHA-256"));
    assert.ok(downloadCopy[lang].checksum.length > 0);
    assert.ok(downloadCopy[lang].githubFallback.includes("GitHub"));
    assert.ok(downloadCopy[lang].githubBypass.includes("GitHub"));
    assert.ok(downloadCopy[lang].directDownloadFallback.length > 0);
    assert.ok(downloadCopy[lang].verifyMismatch.includes("SHA-256"));
    assert.ok(downloadCopy[lang].verifyPassed.includes("SHA-256"));
    assert.ok(downloadCopy[lang].verifyCanceled.length > 0);
    assert.ok(downloadCopy[lang].verifyLocalFile.length > 0);
  }

  const page = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(page, /<span hidden aria-hidden="true">\{asset\.sha256\}/);
  assert.match(page, /data-asset-integrity/);
  assert.match(page, /data-checksum-link/);
  assert.match(page, /data-github-fallback-link/);
  assert.match(page, /data-digest-bypass-link/);
  assert.match(page, /data-verify-file-input/);
  assert.match(page, /data-safety-link/);
  assert.match(page, /<PortableDownloadSection\s+key=\{portableAsset\.key\}/);
  assert.match(page, /resolveVerifiedDownloadUrl\(/);
});
