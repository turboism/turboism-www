import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Inspect the literal localization data without mocking or booting Next.js.
const source = readFileSync(new URL('../src/components/violet-hero.tsx', import.meta.url), 'utf8');
const match = source.match(/const copy = (\{[\s\S]*?\n\});/);
assert.ok(match, 'The hero localization object must be present');
const copy = JSON.parse(JSON.stringify(runInNewContext(`(${match[1]})`, {}, { timeout: 1000 })));

test('supporting copy is reduced to one concise line in every locale', () => {
  assert.equal(copy.zh.lead, undefined);
  assert.equal(copy.en.lead, undefined);
  assert.equal(copy.ja.lead, undefined);
  assert.equal(copy.ko.lead, undefined);
  assert.equal(copy.zh.description, '工具、插件与自动化');
  assert.equal(copy.en.description, 'Tools, plugins, and automation.');
  assert.equal(copy.ja.description, 'ツール、プラグイン、そして自動化。');
  assert.equal(copy.ko.description, '도구, 플러그인, 그리고 자동화.');
});

test('headline punctuation remains unchanged', () => {
  assert.equal(copy.zh.title.join(''), '专注创作。');
  assert.equal(copy.en.title.join(''), 'Just create.');
  assert.equal(copy.ja.title.join(''), '創作に集中。');
  assert.equal(copy.ko.title.join(''), '창작에 집중.');
});

test('hero compatibility line states 5.x release-dependent support and links to the compatibility page', () => {
  assert.equal(copy.en.compatibility, 'Cubism Editor 5.x · supported versions vary by release');
  assert.equal(copy.zh.compatibility, '适配 Cubism Editor 5.x · 各发布支持的版本见兼容性说明');
  assert.equal(copy.ja.compatibility, 'Cubism Editor 5.x 対応 · 対応バージョンはリリースごとに異なります');
  assert.equal(copy.ko.compatibility, 'Cubism Editor 5.x 지원 · 지원 버전은 릴리스마다 다릅니다');
  assert.match(source, /href="https:\/\/turboism\.dev\/docs\/use\/compatibility"/);
});
