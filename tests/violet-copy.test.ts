import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Inspect the literal localization data without mocking or booting Next.js.
const source = readFileSync(new URL('../src/components/violet-hero.tsx', import.meta.url), 'utf8');
const match = source.match(/const copy = (\{[\s\S]*?\n\}) satisfies/);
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

test('headline drops the terminal full stop in every locale', () => {
  assert.equal(copy.zh.title.join(''), '加速创作');
  assert.equal(copy.en.title.join(''), 'Create faster');
  assert.equal(copy.ja.title.join(''), '創作を加速');
  assert.equal(copy.ko.title.join(''), '창작 가속');
  for (const locale of ['en', 'zh', 'ja', 'ko'] as const) assert.doesNotMatch(copy[locale].title.join(''), /[.。]$/);
});

test('hero compatibility line states the supported Cubism Editor range and links to the compatibility page', () => {
  assert.equal(copy.en.compatibility, 'Compatibility notes');
  assert.equal(copy.zh.compatibility, '兼容性说明');
  assert.equal(copy.ja.compatibility, '互換性について');
  assert.equal(copy.ko.compatibility, '호환성 안내');
  for (const locale of ['en', 'zh', 'ja', 'ko'] as const) assert.match(copy[locale].supportAfter, /5\.0\.00 – 5\.3\.04/);
  assert.match(source, /href="https:\/\/turboism\.dev\/docs\/use\/compatibility"/);
});
