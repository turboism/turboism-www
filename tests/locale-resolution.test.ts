import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { LOCALE_SYNC_SCRIPT, resolveLocale, toHtmlLang } from "../src/lib/i18n";

test("toHtmlLang maps zh to zh-CN and preserves other supported locales", () => {
  assert.equal(toHtmlLang("zh"), "zh-CN");
  assert.equal(toHtmlLang("en"), "en");
  assert.equal(toHtmlLang("ja"), "ja");
  assert.equal(toHtmlLang("ko"), "ko");
});

test("resolveLocale prefers valid stored cookie over Accept-Language", () => {
  assert.equal(resolveLocale("zh", "ja-JP,ja;q=0.9"), "zh");
  assert.equal(resolveLocale("ja", "zh-CN,zh;q=0.9"), "ja");
  assert.equal(resolveLocale("ko", "en-US,en;q=0.9"), "ko");
  assert.equal(resolveLocale("en", "zh-CN,zh;q=0.9"), "en");
});

test("resolveLocale falls back to Accept-Language when cookie is missing or invalid", () => {
  assert.equal(resolveLocale(undefined, "ja-JP,ja;q=0.9"), "ja");
  assert.equal(resolveLocale(null, "zh-CN,zh;q=0.9,en;q=0.8"), "zh");
  assert.equal(resolveLocale("", "ko-KR,ko;q=0.9"), "ko");
  assert.equal(resolveLocale("invalid", "  ja,en;q=0.9"), "ja");
  assert.equal(resolveLocale("kr", "fr-FR,fr;q=0.9"), "en");
  assert.equal(resolveLocale(undefined, undefined), "en");
  assert.equal(resolveLocale(null, ""), "en");
});

test("RootLayout renders statically with DEFAULT_LANGUAGE, pre-paint lang sync, and LocaleProvider", () => {
  const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /export default function RootLayout/);
  assert.match(layout, /lang=\{toHtmlLang\(DEFAULT_LANGUAGE\)\}/);
  assert.match(layout, /suppressHydrationWarning/);
  assert.match(layout, /dangerouslySetInnerHTML=\{\{\s*__html:\s*LOCALE_SYNC_SCRIPT\s*\}\}/);
  assert.match(layout, /<LocaleProvider>/);
});

test("RootLayout does not use dynamic server APIs that force per-request SSR", () => {
  const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(layout, /export default async function RootLayout/);
  assert.doesNotMatch(layout, /next\/headers/);
  assert.doesNotMatch(layout, /\bresolveRequestLocale\b/);
  assert.doesNotMatch(layout, /\bcookies\s*\(/);
  assert.doesNotMatch(layout, /\bheaders\s*\(/);
  assert.doesNotMatch(layout, /\bconnection\s*\(/);
  assert.equal(existsSync(new URL("../src/lib/request-locale.ts", import.meta.url)), true);
});

function runLocaleSyncScript({
  cookie = "",
  storage = {},
  denyStorage = false,
  navigatorLanguage = "en-US",
}: {
  cookie?: string;
  storage?: Record<string, string>;
  denyStorage?: boolean;
  navigatorLanguage?: string;
}) {
  const documentElement = { lang: "en" };
  const document = { cookie, documentElement };
  const window = {
    localStorage: {
      getItem(key: string) {
        if (denyStorage) throw new Error("SecurityError");
        return Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null;
      },
    },
    navigator: { language: navigatorLanguage },
  };
  vm.runInNewContext(LOCALE_SYNC_SCRIPT, { document, window });
  return documentElement.lang;
}

test("pre-paint LOCALE_SYNC_SCRIPT resolves cookie, localStorage fallbacks, and navigator.language", () => {
  assert.equal(
    runLocaleSyncScript({ cookie: "turboism-language=zh", navigatorLanguage: "ja-JP" }),
    "zh-CN",
  );
  assert.equal(
    runLocaleSyncScript({ cookie: "other=1; turboism-language=invalid; turboism-language=ja" }),
    "ja",
  );
  assert.equal(runLocaleSyncScript({ cookie: "turboism-language=ko" }), "ko");
  assert.equal(
    runLocaleSyncScript({ cookie: "turboism-language=en", navigatorLanguage: "zh-CN" }),
    "en",
  );
  assert.equal(
    runLocaleSyncScript({
      storage: { "turboism-interface-language": "ja" },
      navigatorLanguage: "ko-KR",
    }),
    "ja",
  );
  assert.equal(
    runLocaleSyncScript({ storage: { "turboism.learn.locale": "zh" }, navigatorLanguage: "en-US" }),
    "zh-CN",
  );
  assert.equal(runLocaleSyncScript({ denyStorage: true, navigatorLanguage: "ko-KR" }), "ko");
  assert.equal(runLocaleSyncScript({ denyStorage: true, navigatorLanguage: "zh-TW" }), "zh-CN");
  assert.equal(runLocaleSyncScript({ navigatorLanguage: "fr-FR" }), "en");
});

test("marketing and download pages use shared useLocale instead of hardcoded DEFAULT_LANGUAGE snapshots", () => {
  const files = [
    "../src/components/marketing-viewport-shell.tsx",
    "../src/components/site-header.tsx",
    "../src/components/features-page.tsx",
    "../src/components/about-page.tsx",
    "../src/components/sponsor-page.tsx",
    "../src/components/download-page.tsx",
    "../src/components/changelog-page.tsx",
  ];
  for (const relativePath of files) {
    const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
    assert.match(source, /useLocale\(\)/, `${relativePath} should read locale via useLocale()`);
    assert.doesNotMatch(
      source,
      /useSyncExternalStore/,
      `${relativePath} should not duplicate useSyncExternalStore`,
    );
    assert.doesNotMatch(
      source,
      /document\.documentElement\.lang/,
      `${relativePath} should not duplicate documentElement.lang sync`,
    );
  }

  for (const routePath of [
    "../src/app/page.tsx",
    "../src/app/privacy/page.tsx",
    "../src/app/terms/page.tsx",
    "../src/app/about/page.tsx",
    "../src/app/features/page.tsx",
    "../src/app/sponsor/page.tsx",
    "../src/app/changelog/page.tsx",
  ]) {
    const route = readFileSync(new URL(routePath, import.meta.url), "utf8");
    assert.match(route, /resolveRequestLocale\(\)/, `${routePath} should resolve locale on server`);
    assert.doesNotMatch(route, /useSyncExternalStore/);
    assert.doesNotMatch(route, /document\.documentElement\.lang/);
  }

  const downloadRoute = readFileSync(
    new URL("../src/app/download/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(downloadRoute, /resolveRequestLocale\(\)/);
  assert.doesNotMatch(downloadRoute, /initialLocale/);

  const localeProvider = readFileSync(
    new URL("../src/components/locale-provider.tsx", import.meta.url),
    "utf8",
  );
  assert.match(localeProvider, /window\.addEventListener\("pageshow", callback\)/);
});
