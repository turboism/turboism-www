import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const hero = readFileSync(new URL('../src/components/violet-hero.tsx', import.meta.url), 'utf8');
const sponsor = readFileSync(new URL('../src/components/sponsor-page.tsx', import.meta.url), 'utf8');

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

test('sponsor page explains personal maintenance and omits secondary support links', () => {
  assert.match(sponsor, /Turboism是一个个人维护的开源项目, 开发者无法从中获取收益, 如果你愿意让这个项目长期发展, 请考虑支持我们/);
  assert.doesNotMatch(sponsor, /自愿支持，金额由你决定/);
  assert.doesNotMatch(sponsor, /看看一起走来的人/);
  assert.doesNotMatch(sponsor, /className=\{styles\.note\}/);
  assert.doesNotMatch(sponsor, /href="\/thanks"/);
});

// Read the actual localized data without importing the client component or CSS.
const sponsorMatch = sponsor.match(/const copy = (\{[\s\S]*?\n\});/);
assert.ok(sponsorMatch, 'Sponsor localization data must be present');
const sponsorCopy = JSON.parse(JSON.stringify(runInNewContext(`(${sponsorMatch[1]})`, {}, {timeout: 1000})));
for (const language of ['zh', 'en', 'ja', 'ko']) {
  test(`${language} sponsor page removes only the introductory tagline`, () => {
    assert.equal(sponsorCopy[language].lead, undefined);
    for (const key of ['eyebrow', 'first', 'mark', 'body', 'button', 'unifans', 'githubStar', 'other', 'contribute', 'github', 'footer']) {
      assert.ok(sponsorCopy[language][key].trim(), `${language} ${key} must be retained`);
    }
  });
}
test('sponsor page omits the tagline paragraph but retains support destinations', () => {
  assert.doesNotMatch(sponsor, /text\.lead|styles\.lead/);
  assert.match(sponsor, /<p className=\{styles\.body\}>\{text\.body\}<\/p>/);
  assert.match(sponsor, /href="https:\/\/ifdian\.net\/a\/raintrap341"/);
  assert.match(sponsor, /href="https:\/\/app\.unifans\.io\/c\/raintrap341"/);
  assert.match(sponsor, /href="https:\/\/github\.com\/turboism\/Turboism"/);
});
