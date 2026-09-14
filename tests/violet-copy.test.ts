import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Inspect the literal localization data without mocking or booting Next.js.
const source = readFileSync(new URL('../src/components/violet-hero.tsx', import.meta.url), 'utf8');
const match = source.match(/const copy = (\{[\s\S]*?\n\});/);
assert.ok(match, 'The hero localization object must be present');
const copy = JSON.parse(JSON.stringify(runInNewContext(`(${match[1]})`, {}, { timeout: 1000 })));

test('Chinese supporting copy has no terminal full stops', () => {
  assert.equal(copy.zh.description, '工具、插件与自动化');
  for (const locale of ['en', 'zh', 'ja', 'ko']) {
    assert.equal(copy[locale].lead, undefined);
    assert.equal(typeof copy[locale].description, 'string');
  }
});

test('Headline punctuation and other locales remain unchanged', () => {
  assert.equal(copy.zh.title.join(''), '专注创作。');
  assert.equal(copy.en.title.join(''), 'Just create.');
  assert.equal(copy.ja.title.join(''), '創作に集中。');
  assert.equal(copy.ko.title.join(''), '창작에 집중.');
  assert.equal(copy.en.description, 'Tools, plugins, and automation.');
  assert.equal(copy.ja.description, 'ツール、プラグイン、そして自動化。');
});
