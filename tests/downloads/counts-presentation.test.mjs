import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/components/download-counts.tsx', import.meta.url), 'utf8');

test('download hover copy omits counting-policy explanations in every locale', () => {
  assert.doesNotMatch(source, /\b(?:note|history|policy)\s*:/);
  assert.doesNotMatch(source, /\btext\.(?:note|history|policy)\b/);
});

test('download details retain source totals, real collection time and unavailable states', () => {
  assert.match(source, /data-count-official/);
  assert.match(source, /data-count-github/);
  assert.match(source, /<time dateTime=\{counts\.official\.since\}/);
  assert.match(source, /text\.since/);
  assert.match(source, /text\.unknown/);
  assert.match(source, /text\.partial/);
  assert.match(source, /loadDownloadCounts\(version, fetch, controller\.signal\)/);
});
