import { persistLanguagePreference, readLanguagePreference } from "@/brand/language-preference.mjs";
export type Language = "en" | "zh" | "ja" | "ko";

export const DEFAULT_LANGUAGE: Language = "en";
export const LANGUAGE_COOKIE = "turboism-language";
export const LANGUAGE_STORAGE_KEY = LANGUAGE_COOKIE;
export const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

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

export const translations = {
  en: {
    hero: {
      title1: "Extend & Automate",
      title2: "Live2D Cubism",
      description:
        "There's a lot of automation that can happen that isn't a replacement of humans, but of mind-numbing behavior.",
      author: "— Stewart Butterfield",
      download: "Download",
      docs: "Documentation",
    },
    nav: {
      home: "Home",
      features: "Features",
      docs: "Docs",
      plugins: "Plugins",
      learn: "Learn",
      chat: "Chat",
      download: "Download",
      github: "GitHub",
      contact: "Contact",
    },
  },
  zh: {
    hero: {
      title1: "扩展与自动化",
      title2: "Live2D Cubism",
      description: "许多自动化并非为了取代人类，而是为了消除那些令人麻木的重复劳动。",
      author: "— Stewart Butterfield",
      download: "下载",
      docs: "查看文档",
    },
    nav: {
      home: "首页",
      features: "特性",
      docs: "文档",
      plugins: "插件",
      learn: "学习",
      chat: "聊天",
      download: "下载",
      github: "GitHub",
      contact: "联系我们",
    },
  },
  ko: {
    hero: {
      title1: "확장과 자동화",
      title2: "Live2D Cubism",
      description: "자동화는 사람을 대체하기보다, 지루하고 반복적인 일을 대신할 수 있습니다.",
      author: "— Stewart Butterfield",
      download: "다운로드",
      docs: "문서 보기",
    },
    nav: {
      home: "홈",
      features: "기능",
      docs: "문서",
      plugins: "플러그인",
      learn: "배우기",
      chat: "채팅",
      download: "다운로드",
      github: "GitHub",
      contact: "문의",
    },
  },
  ja: {
    hero: {
      title1: "拡張と自動化",
      title2: "Live2D Cubism",
      description: "人間の代わりになるのではなく、退屈な作業を代行する自動化はたくさんあります。",
      author: "— Stewart Butterfield",
      download: "ダウンロード",
      docs: "ドキュメント",
    },
    nav: {
      home: "ホーム",
      features: "特徴",
      docs: "ドキュメント",
      plugins: "プラグイン",
      learn: "学ぶ",
      chat: "チャット",
      download: "ダウンロード",
      github: "GitHub",
      contact: "お問い合わせ",
    },
  },
};
