import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { capabilities } from "../src/components/violet-hero";
import { docsPath, homeSectionCopy } from "../src/data/home-copy";

// Inspect the literal localization data without mocking or booting Next.js.
const source = readFileSync(new URL("../src/components/violet-hero.tsx", import.meta.url), "utf8");
const match = source.match(/const copy = (\{[\s\S]*?\n\});/);
assert.ok(match, "The hero localization object must be present");
const copy = JSON.parse(JSON.stringify(runInNewContext(`(${match[1]})`, {}, { timeout: 1000 })));

test("capabilities list contains exactly 21 words across all supported locales in the approved order", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    assert.equal(capabilities[locale].length, 21, `${locale} must have 21 capability words`);
  }

  assert.deepEqual(capabilities.zh, [
    "参数批量转移",
    "镜像编辑",
    "选区笔刷",
    "3D 模型导入",
    "纹理集自动排版",
    "外部 PSD 编辑",
    "PSD 剪贴蒙版导入",
    "蒙版重复检查",
    "命令面板 (Ctrl+K)",
    "历史记录面板",
    "面板关键词过滤",
    "最近文件预览",
    "编辑器性能优化",
    "CPU / FPS / 内存监测",
    "ACP 智能体",
    "MCP",
    "WebDAV 自动备份",
    "受保护导出",
    "面板标签配色",
    "自定义主题",
    "插件 SDK 与模板",
  ]);

  assert.deepEqual(capabilities.en, [
    "Batch parameter transfer",
    "Mirror editing",
    "Selection brush",
    "3D model import",
    "Texture atlas packing",
    "External PSD editing",
    "PSD clipping mask import",
    "Duplicate mask check",
    "Command palette (Ctrl+K)",
    "History panel",
    "Palette keyword filter",
    "Recent file previews",
    "Editor performance tuning",
    "CPU / FPS / Memory",
    "ACP agents",
    "MCP",
    "WebDAV auto-backup",
    "Protected export",
    "Palette label colors",
    "Custom themes",
    "Plugin SDK & template",
  ]);

  assert.deepEqual(capabilities.ja, [
    "パラメータ一括転送",
    "ミラー編集",
    "選択ブラシ",
    "3D モデル読み込み",
    "テクスチャアトラス自動配置",
    "外部 PSD 編集",
    "PSD クリッピングマスク読み込み",
    "マスク重複チェック",
    "コマンドパレット (Ctrl+K)",
    "履歴パネル",
    "パレットのキーワード絞り込み",
    "最近のファイルのプレビュー",
    "エディタのパフォーマンス最適化",
    "CPU / FPS / メモリ",
    "ACP エージェント",
    "MCP",
    "WebDAV 自動バックアップ",
    "保護付き書き出し",
    "パレットラベルの色分け",
    "カスタムテーマ",
    "プラグイン SDK とテンプレート",
  ]);

  assert.deepEqual(capabilities.ko, [
    "파라미터 일괄 전송",
    "미러 편집",
    "선택 브러시",
    "3D 모델 가져오기",
    "텍스처 아틀라스 자동 배치",
    "외부 PSD 편집",
    "PSD 클리핑 마스크 가져오기",
    "마스크 중복 검사",
    "명령 팔레트 (Ctrl+K)",
    "기록 패널",
    "팔레트 키워드 필터",
    "최근 파일 미리보기",
    "에디터 성능 최적화",
    "CPU / FPS / 메모리",
    "ACP 에이전트",
    "MCP",
    "WebDAV 자동 백업",
    "보호된 내보내기",
    "팔레트 라벨 색상",
    "사용자 테마",
    "플러그인 SDK 및 템플릿",
  ]);
});

test("retired capabilities are absent from every locale", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const list = capabilities[locale];
    assert.ok(!list.includes("Mirror-axis rotation"));
    assert.ok(!list.includes("Undo history navigation"));
    assert.ok(!list.includes("Custom plugins"));
    assert.ok(!list.includes("Script automation"));
    assert.ok(!list.includes("Filter bar"));
    assert.ok(!list.includes("Mask relationship import"));
    assert.ok(!list.includes("镜像轴旋转"));
    assert.ok(!list.includes("撤销历史导航"));
    assert.ok(!list.includes("自定义插件"));
    assert.ok(!list.includes("脚本自动化"));
    assert.ok(!list.includes("过滤栏"));
    assert.ok(!list.includes("蒙版关系导入"));
  }
});

test("supporting copy is reduced to one concise line in every locale", () => {
  assert.equal(copy.zh.lead, undefined);
  assert.equal(copy.en.lead, undefined);
  assert.equal(copy.ja.lead, undefined);
  assert.equal(copy.ko.lead, undefined);
  assert.equal(copy.zh.description, "工具、插件与自动化");
  assert.equal(copy.en.description, "Tools, plugins, and automation.");
  assert.equal(copy.ja.description, "ツール、プラグイン、そして自動化。");
  assert.equal(copy.ko.description, "도구, 플러그인, 그리고 자동화.");
});

test("headline drops the terminal full stop in every locale", () => {
  assert.equal(copy.zh.title.join(""), "专注创作");
  assert.equal(copy.en.title.join(""), "Just create");
  assert.equal(copy.ja.title.join(""), "創作に集中");
  assert.equal(copy.ko.title.join(""), "창작에 집중");
  for (const locale of ["en", "zh", "ja", "ko"] as const)
    assert.doesNotMatch(copy[locale].title.join(""), /[.。]$/);
});

test("hero eyebrow is localized across all four locales without hardcoded English leakage", () => {
  assert.equal(copy.en.eyebrow, "LESS ROUTINE, MORE CREATION");
  assert.match(copy.zh.eyebrow, /[\u4e00-\u9fff]/);
  assert.match(copy.ja.eyebrow, /[\u3040-\u30ff\u4e00-\u9fff]/);
  assert.match(copy.ko.eyebrow, /[가-힣]/);
  for (const locale of ["zh", "ja", "ko"] as const) {
    assert.notEqual(copy[locale].eyebrow, copy.en.eyebrow);
  }
  assert.match(source, /<p className="vh-eyebrow">\{text\.eyebrow\}<\/p>/);
  assert.doesNotMatch(source, /<p className="vh-eyebrow">LESS ROUTINE, MORE CREATION<\/p>/);
});

test("hero compatibility line states the supported Cubism Editor range and links to the locale-preserving compatibility page", () => {
  assert.equal(copy.en.compatibility, "Compatibility notes");
  assert.equal(copy.zh.compatibility, "兼容性说明");
  assert.equal(copy.ja.compatibility, "互換性について");
  assert.equal(copy.ko.compatibility, "호환성 안내");
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    assert.match(copy[locale].supportAfter, /5\.0\.00 – 5\.3\.05/);
    assert.equal(docsPath(locale, "use/compatibility"), `/docs/${locale}/use/compatibility`);
    assert.equal(docsPath(locale), `/docs/${locale}`);
  }
  assert.match(source, /docsPath\(lang,\s*['"]use\/compatibility['"]\)/);
  assert.match(source, /href="\/download"/);
  assert.match(source, /href="\/features"/);
  assert.match(source, /href="\/plugins"/);
});

test("Direction B long-page sections have complete en/zh/ja/ko localization parity", () => {
  const enKeys = JSON.stringify(Object.keys(homeSectionCopy.en).sort());
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const sections = homeSectionCopy[locale];
    assert.equal(JSON.stringify(Object.keys(sections).sort()), enKeys);
    assert.equal(sections.highlights.items.length, 4, `${locale} must have 4 highlight cards`);
    assert.equal(sections.preview.workflow.paramRows.length, 4);
    assert.equal(sections.preview.performance.metrics.length, 3);
    assert.equal(sections.preview.mcp.commands.length, 3);
    assert.equal(sections.closing.rangeValue, "5.0.00 – 5.3.05");
  }
  assert.match(homeSectionCopy.zh.highlights.heading, /[\u4e00-\u9fff]/);
  assert.match(homeSectionCopy.ja.highlights.heading, /[\u3040-\u30ff\u4e00-\u9fff]/);
  assert.match(homeSectionCopy.ko.highlights.heading, /[가-힣]/);
});

test("homepage platform labels state Windows x64 and link MCP docs deeply", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const sections = homeSectionCopy[locale];
    assert.match(
      sections.closing.platformValue,
      /Windows x64/,
      `${locale} closing.platformValue must specify Windows x64`,
    );
    assert.doesNotMatch(
      sections.closing.platformValue,
      /^Windows\s*[&/]\s*macOS$/,
      `${locale} closing.platformValue must not claim unqualified macOS support`,
    );
    assert.equal(docsPath(locale, "build-a-plugin/mcp"), `/docs/${locale}/build-a-plugin/mcp`);
  }
  assert.match(source, /docsPath\(lang,\s*['"]build-a-plugin\/mcp['"]\)/);
});
