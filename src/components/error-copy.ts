import type { Language } from "@/lib/i18n";

const en = {
  notFound: {
    code: "404",
    eyebrow: "PAGE NOT FOUND",
    title: "This page could not be found",
    description:
      "The link may be outdated or the address may have been mistyped. Return to the home page or head straight to downloads.",
  },
  runtime: {
    code: "500",
    eyebrow: "SOMETHING WENT WRONG",
    title: "An unexpected error occurred",
    description:
      "We hit a temporary problem while rendering this page. You can try again in place or return to the home page.",
  },
  actions: {
    retry: "Try again",
    home: "Back to home",
    download: "View downloads",
  },
  referenceLabel: "Error reference",
};

export type ErrorCopy = typeof en;

export const errorCopy: Record<Language, ErrorCopy> = {
  en,
  zh: {
    notFound: {
      code: "404",
      eyebrow: "页面未找到",
      title: "找不到该页面",
      description: "该链接可能已失效或地址输入有误。你可以返回首页，或直接前往下载页。",
    },
    runtime: {
      code: "500",
      eyebrow: "页面加载出错",
      title: "页面渲染时发生意外错误",
      description: "渲染当前页面时遇到了临时问题。你可以原地重试，或先返回首页。",
    },
    actions: {
      retry: "重试",
      home: "返回首页",
      download: "查看下载页",
    },
    referenceLabel: "错误参考编号",
  },
  ja: {
    notFound: {
      code: "404",
      eyebrow: "ページが見つかりません",
      title: "お探しのページは見つかりませんでした",
      description:
        "リンクが古いか、URL が正しくない可能性があります。ホームへ戻るか、ダウンロードページをご利用ください。",
    },
    runtime: {
      code: "500",
      eyebrow: "エラーが発生しました",
      title: "予期しないエラーが発生しました",
      description:
        "ページの表示中に一時的な問題が発生しました。再試行するか、ホームへお戻りください。",
    },
    actions: {
      retry: "再試行",
      home: "ホームへ戻る",
      download: "ダウンロードを見る",
    },
    referenceLabel: "エラー参照 ID",
  },
  ko: {
    notFound: {
      code: "404",
      eyebrow: "페이지를 찾을 수 없습니다",
      title: "요청하신 페이지를 찾을 수 없습니다",
      description:
        "링크가 만료되었거나 주소가 잘못 입력되었을 수 있습니다. 홈으로 돌아가거나 다운로드 페이지로 이동해 주세요.",
    },
    runtime: {
      code: "500",
      eyebrow: "문제가 발생했습니다",
      title: "예기치 않은 오류가 발생했습니다",
      description:
        "이 페이지를 표시하는 중 일시적인 문제가 발생했습니다. 다시 시도하거나 홈으로 돌아가 주세요.",
    },
    actions: {
      retry: "다시 시도",
      home: "홈으로 돌아가기",
      download: "다운로드 페이지 보기",
    },
    referenceLabel: "오류 참조 코드",
  },
};
