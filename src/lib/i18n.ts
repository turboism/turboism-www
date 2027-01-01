import { persistLanguagePreference, readLanguagePreference } from "@/brand/language-preference.mjs";
export type Language = "en" | "zh" | "ja" | "ko";

export const DEFAULT_LANGUAGE: Language = "en";
export const LANGUAGE_COOKIE = "turboism-language";

const languages: readonly Language[] = ["en", "zh", "ja", "ko"];

export function isLanguage(value: string | null | undefined): value is Language {
  return languages.includes(value as Language);
}

export function toHtmlLang(locale: Language): "en" | "zh-CN" | "ja" | "ko" {
  return locale === "zh" ? "zh-CN" : locale;
}

/**
 * Self-contained pre-paint script that mirrors readLanguagePreference() in
 * src/brand/language-preference.mjs and updates document.documentElement.lang
 * before first paint on statically prerendered pages.
 */
export const LOCALE_SYNC_SCRIPT =
  `(function(){try{` +
  `var v=function(x){return x==='en'||x==='zh'||x==='ja'||x==='ko';};` +
  `var m=document.cookie.split(/;\\s*/).filter(function(r){return r.indexOf('${LANGUAGE_COOKIE}=')===0;}).map(function(r){return r.slice(${LANGUAGE_COOKIE.length + 1});}).find(v);` +
  `if(!m){try{var ks=['${LANGUAGE_COOKIE}','turboism-interface-language','turboism.learn.locale'];for(var i=0;i<ks.length;i++){var s=window.localStorage.getItem(ks[i]);if(v(s)){m=s;break;}}}catch(e){}}` +
  `if(!m){var n=(window.navigator&&window.navigator.language||'').split('-')[0].toLowerCase();if(v(n))m=n;}` +
  `if(m)document.documentElement.lang=m==='zh'?'zh-CN':m;` +
  `}catch(e){}})();`;

export function resolveLocale(stored?: string | null, acceptLanguage?: string | null): Language {
  if (isLanguage(stored)) return stored;
  const accept = acceptLanguage?.split(",")[0]?.trim().toLowerCase() ?? "";
  if (accept.startsWith("zh")) return "zh";
  if (accept.startsWith("ja")) return "ja";
  if (accept.startsWith("ko")) return "ko";
  return DEFAULT_LANGUAGE;
}

export function readStoredLanguage(): Language | null {
  return readLanguagePreference();
}

export function persistLanguage(language: Language): void {
  persistLanguagePreference(language);
}
