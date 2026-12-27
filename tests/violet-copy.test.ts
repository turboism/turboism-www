import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { docsPath } from "../src/data/home-copy";

// Inspect the literal localization data without mocking or booting Next.js.
const source = readFileSync(new URL("../src/components/violet-hero.tsx", import.meta.url), "utf8");
const match = source.match(/const copy = (\{[\s\S]*?\n\});/);
assert.ok(match, "The hero localization object must be present");
const copy = JSON.parse(JSON.stringify(runInNewContext(`(${match[1]})`, {}, { timeout: 1000 })));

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
  assert.equal(copy.zh.title.join(""), "加速创作");
  assert.equal(copy.en.title.join(""), "Just create");
  assert.equal(copy.ja.title.join(""), "創作に集中");
  assert.equal(copy.ko.title.join(""), "창작에 집중");
  for (const locale of ["en", "zh", "ja", "ko"] as const)
    assert.doesNotMatch(copy[locale].title.join(""), /[.。]$/);
});

test("hero drops the tagline eyebrow line in every locale", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    assert.equal(copy[locale].eyebrow, undefined);
  }
  assert.doesNotMatch(source, /vh-eyebrow|LESS ROUTINE, MORE CREATION|减少重复，专注创作/);
  const css = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /\.vh-eyebrow\b/);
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
  assert.match(source, /<VioletHeroActions/);
  const actions = readFileSync(
    new URL("../src/components/violet-hero-actions.tsx", import.meta.url),
    "utf8",
  );
  assert.match(actions, /href="\/download"/);
  assert.match(actions, /href="\/features"/);
});

test("the headline highlight and lift cover the whole line, not one word", () => {
  const css = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
  const h1 = css.match(/\.vh-copy h1 \{[^}]*\}/)?.[0] ?? "";
  assert.match(h1, /position: relative;/);
  assert.match(css, /\.vh-copy h1::before \{[^}]*background: var\(--tb-yellow\)/);
  assert.match(css, /\.vh-copy h1:hover \{[^}]*transform: translateY\(-2px\) rotate\(-1deg\)/);
  assert.doesNotMatch(css, /\.vh-copy h1 em::before/);
  assert.doesNotMatch(css, /\.vh-copy h1 em:hover/);
});

test("hero copy container does not disable pointer events on action buttons or compatibility links", () => {
  const css = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
  const copyBlock = css.match(/\.vh-copy \{[^}]*\}/)?.[0] ?? "";
  assert.ok(copyBlock, "The .vh-copy rule must be present");
  assert.doesNotMatch(
    copyBlock,
    /pointer-events:\s*none/,
    ".vh-copy must not set pointer-events: none because it blocks .vh-actions and .vh-compat links",
  );
});
