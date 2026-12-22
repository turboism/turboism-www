import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveLocale, toHtmlLang } from '../src/lib/i18n';

test('toHtmlLang maps zh to zh-CN and preserves other supported locales', () => {
  assert.equal(toHtmlLang('zh'), 'zh-CN');
  assert.equal(toHtmlLang('en'), 'en');
  assert.equal(toHtmlLang('ja'), 'ja');
  assert.equal(toHtmlLang('ko'), 'ko');
});

test('resolveLocale prefers valid stored cookie over Accept-Language', () => {
  assert.equal(resolveLocale('zh', 'ja-JP,ja;q=0.9'), 'zh');
  assert.equal(resolveLocale('ja', 'zh-CN,zh;q=0.9'), 'ja');
  assert.equal(resolveLocale('ko', 'en-US,en;q=0.9'), 'ko');
  assert.equal(resolveLocale('en', 'zh-CN,zh;q=0.9'), 'en');
});

test('resolveLocale falls back to Accept-Language when cookie is missing or invalid', () => {
  assert.equal(resolveLocale(undefined, 'ja-JP,ja;q=0.9'), 'ja');
  assert.equal(resolveLocale(null, 'zh-CN,zh;q=0.9,en;q=0.8'), 'zh');
  assert.equal(resolveLocale('', 'ko-KR,ko;q=0.9'), 'ko');
  assert.equal(resolveLocale('invalid', '  ja,en;q=0.9'), 'ja');
  assert.equal(resolveLocale('kr', 'fr-FR,fr;q=0.9'), 'en');
  assert.equal(resolveLocale(undefined, undefined), 'en');
  assert.equal(resolveLocale(null, ''), 'en');
});

test('RootLayout resolves request locale and wraps AnnouncementBanner and children in LocaleProvider', () => {
  const layout = readFileSync(new URL('../src/app/layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /export default async function RootLayout/);
  assert.match(layout, /await resolveRequestLocale\(\)/);
  assert.match(layout, /lang=\{toHtmlLang\(initialLocale\)\}/);
  assert.match(layout, /<LocaleProvider initialLocale=\{initialLocale\}>/);
  assert.doesNotMatch(layout, /<html lang="en"/);
});

test('marketing and download pages use shared useLocale instead of hardcoded DEFAULT_LANGUAGE snapshots', () => {
  const files = [
    '../src/app/page.tsx',
    '../src/components/features-page.tsx',
    '../src/components/about-page.tsx',
    '../src/components/legal-page.tsx',
    '../src/components/sponsor-page.tsx',
    '../src/components/download-page.tsx',
  ];
  for (const relativePath of files) {
    const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
    assert.match(source, /useLocale\(\)/, `${relativePath} should read locale via useLocale()`);
    assert.doesNotMatch(source, /useSyncExternalStore/, `${relativePath} should not duplicate useSyncExternalStore`);
    assert.doesNotMatch(source, /document\.documentElement\.lang/, `${relativePath} should not duplicate documentElement.lang sync`);
  }

  const downloadRoute = readFileSync(new URL('../src/app/download/page.tsx', import.meta.url), 'utf8');
  assert.match(downloadRoute, /resolveRequestLocale/);
});
