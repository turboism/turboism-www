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
  assert.equal(copy.zh.lead, '为 Live2D Cubism，多添一点可能');
  assert.deepEqual(copy.zh.description, ['工具、插件与自动化', '少一点重复，把时间留给真正喜欢的事']);
});

test('Headline punctuation and other locales remain unchanged', () => {
  assert.equal(copy.zh.title.join(''), '专注创作。');
  assert.equal(copy.en.title.join(''), 'Just create.');
  assert.equal(copy.ja.title.join(''), '創作に集中。');
  assert.equal(copy.en.lead, 'A little more possibility for Live2D Cubism.');
  assert.equal(copy.ja.lead, 'Live2D Cubism に、もう少しの可能性を。');
});
