import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const hero = await readFile(new URL('../src/components/violet-hero.tsx', import.meta.url), 'utf8');
const sponsor = await readFile(new URL('../src/components/sponsor-page.tsx', import.meta.url), 'utf8');

test('homepage supporting copy is intentionally reduced in every locale', () => {
  for (const text of [
    '为 Live2D Cubism，多添一点可能',
    '少一点重复，把时间留给真正喜欢的事',
    'A little more possibility for Live2D Cubism.',
    'Less repetition. More time for what you love.',
    'Live2D Cubism に、もう少しの可能性を。',
    '繰り返しを減らし、好きなことに時間を。',
    'Live2D Cubism에 더 많은 가능성을.',
    '반복은 줄이고, 좋아하는 일에 더 많은 시간을.',
  ]) assert.doesNotMatch(hero, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('sponsor page explains personal maintenance and omits the secondary support links', () => {
  assert.match(sponsor, /Turboism 是一个个人维护的开源项目，开发者无法从中获取收益，如果你愿意让这个项目长期发展，请考虑支持我们/);
  assert.doesNotMatch(sponsor, /自愿支持，金额由你决定/);
  assert.doesNotMatch(sponsor, /看看一起走来的人/);
  assert.doesNotMatch(sponsor, /className=\{styles\.note\}/);
  assert.doesNotMatch(sponsor, /href="\/thanks"/);
});
