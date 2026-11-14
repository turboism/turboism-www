import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hero = readFileSync('src/components/violet-hero.tsx', 'utf8');
const sponsor = readFileSync('src/components/sponsor-page.tsx', 'utf8');
const about = readFileSync('src/components/about-page.tsx', 'utf8');
test('homepage removes the requested supporting lines rather than leaving empty layout elements', () => {
  assert.doesNotMatch(hero, /为 Live2D Cubism，多添一点可能|少一点重复，把时间留给真正喜欢的事/);
  assert.doesNotMatch(hero, /className="vh-lead"|text\.description\[1\]/);
  assert.match(hero, /工具、插件与自动化/);
  assert.match(hero, /className="vh-primary"/);
  assert.match(hero, /className="vh-secondary"/);
});
test('sponsor copy explains personal maintenance and removes the optional note and acknowledgements CTA', () => {
  assert.match(sponsor, /Turboism是一个个人维护的开源项目, 开发者无法从中获取收益, 如果你愿意让这个项目长期发展, 请考虑支持我们/);
  assert.doesNotMatch(sponsor, /每一份支持，都让这个项目多一点继续打磨的空间|自愿支持，金额由你决定|看看一起走来的人/);
  assert.doesNotMatch(sponsor, /text\.note|text\.thanks|href="\/thanks"/);
  assert.match(sponsor, /https:\/\/ifdian\.net\/a\/raintrap341/);
  assert.match(sponsor, /https:\/\/app\.unifans\.io\/c\/raintrap341/);
  assert.match(sponsor, /https:\/\/github\.com\/turboism\/Turboism/);
  assert.match(sponsor, /通过 GitHub Star 支持/);
});
test('sponsor page styles lock vertical scrolling to fit a single viewport', () => {
  const css = readFileSync('src/components/sponsor-page.module.css', 'utf8');
  assert.match(css, /html:has\(\.tb-sponsor-page\)/);
  assert.match(css, /overflow:\s*hidden/);
  assert.match(css, /overscroll-behavior:\s*none/);
  assert.match(css, /height:\s*calc\(100dvh - var\(--tb-announcement-height, 0px\)\)/);
  assert.match(sponsor, /tb-sponsor-page/);
});
test('about page merges the maintainer section into one pricing question and keeps support links', () => {
  assert.doesNotMatch(about, /openTitle|Who makes it\?|谁在维护|誰が作っている|누가 만드나요/);
  assert.doesNotMatch(about, /Is it paid\?|这是收费的吗|有料ですか|유료인가요/);
  assert.doesNotMatch(about, /由我个人维护|本可以私下收费分发它|maintained by me personally|心血を注いできたのだから|많은 정성을 쏟았기에/);
  assert.match(about, /我需要付费吗？/);
  assert.match(about, /目前由我单人维护。我把它分享给你，这是一束来自另一个人的花。/);
  assert.match(about, /currently maintained by me alone\. I am sharing it with you: a bouquet from another person\./);
  assert.match(about, /現在は私一人でメンテナンスしています。あなたにこれを贈ります。これは、別の人からの花束です。/);
  assert.match(about, /현재 저 혼자 유지·관리하고 있습니다\. 이것을 당신에게 나눕니다\. 이것은 다른 사람이 건네는 꽃다발입니다\./);
  assert.match(about, /href="\/sponsor"/);
  assert.match(about, /https:\/\/www\.raintrap341\.com\//);
});
