import type { Language } from "@/lib/i18n";

export type SponsorPlatformId = "afdian" | "kofi" | "unifans";

export type SponsorCopy = {
  first: string;
  mark: string;
  end: string;
  body: string;
  button: string;
  kofi: string;
  unifans: string;
  githubStar: string;
  platforms: Record<SponsorPlatformId, { name: string; hint: string }>;
  other: string;
  contribute: string;
  supportersTitle: string;
  viewAllSupporters: string;
};

export const sponsorCopy: Record<Language, SponsorCopy> = {
  ko: {
    first: "",
    mark: "Help!",
    end: "",
    body: "And I do appreciate you being round.",
    button: "Afdian에서 후원하기",
    kofi: "Ko-fi에서 후원하기",
    unifans: "Unifans에서 후원하기",
    githubStar: "GitHub Star로 지원하기",
    platforms: {
      afdian: { name: "Afdian", hint: "WeChat Pay · Alipay" },
      kofi: { name: "Ko-fi", hint: "PayPal · 카드 간편 후원" },
      unifans: { name: "Unifans", hint: "멤버십 · 일회성 후원" },
    },
    other: "다양한 방법으로 함께할 수 있어요",
    contribute: "문제 제보, 아이디어 공유, 코드 기여",
    supportersTitle: "Turboism을 후원해 주신 분들:",
    viewAllSupporters: "모두 보기",
  },
  zh: {
    first: "",
    mark: "Help!",
    end: "",
    body: "And I do appreciate you being round.",
    button: "通过爱发电支持",
    kofi: "通过 Ko-fi 支持",
    unifans: "通过引力圈支持",
    githubStar: "通过 GitHub Star 支持",
    platforms: {
      afdian: { name: "爱发电", hint: "微信 · 支付宝" },
      kofi: { name: "Ko-fi", hint: "PayPal · 国际银行卡" },
      unifans: { name: "引力圈", hint: "订阅 · 单次赞助" },
    },
    other: "不止一种支持方式",
    contribute: "报告问题、分享想法，或贡献代码",
    supportersTitle: "这些人都支持过 Turboism:",
    viewAllSupporters: "查看所有",
  },
  en: {
    first: "",
    mark: "Help!",
    end: "",
    body: "And I do appreciate you being round.",
    button: "Support on Afdian",
    kofi: "Support on Ko-fi",
    unifans: "Support on Unifans",
    githubStar: "Support via GitHub Star",
    platforms: {
      afdian: { name: "Afdian", hint: "WeChat Pay · Alipay" },
      kofi: { name: "Ko-fi", hint: "PayPal · Card · Tips" },
      unifans: { name: "Unifans", hint: "Memberships · Tips" },
    },
    other: "More than one way to help",
    contribute: "Report a bug, share an idea, or contribute code",
    supportersTitle: "People who have supported Turboism:",
    viewAllSupporters: "View all",
  },
  ja: {
    first: "",
    mark: "Help!",
    end: "",
    body: "And I do appreciate you being round.",
    button: "愛発電で支援する",
    kofi: "Ko-fi で支援する",
    unifans: "Unifans で支援する",
    githubStar: "GitHub Star で支援する",
    platforms: {
      afdian: { name: "愛発電", hint: "WeChat Pay · Alipay" },
      kofi: { name: "Ko-fi", hint: "PayPal · クレジットカード" },
      unifans: { name: "Unifans", hint: "メンバーシップ · 単発支援" },
    },
    other: "支援のかたちは、ひとつではありません",
    contribute: "不具合の報告、アイデアの共有、コードの貢献",
    supportersTitle: "Turboism を支援してくださった方々:",
    viewAllSupporters: "すべて見る",
  },
};
