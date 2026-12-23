"use client";

import { useEffect, useRef } from "react";
import { SlidingNumber } from "@/components/motion/sliding-number";
import type { Language } from "@/lib/i18n";
import { type DownloadCounts } from "@/lib/releases/download-counts.mjs";
import styles from "./download-counts.module.css";

const copy = {
  ko: {
    label: "다운로드",
    suffix: "회",
    title: "이 버전의 다운로드 통계",
    official: "공식 다운로드",
    github: "GitHub",
    since: "공식 집계 시작일",
    unknown: "통계를 불러올 수 없습니다",
    partial: "일부 통계를 불러올 수 없습니다",
  },
  zh: {
    label: "下载",
    suffix: " 次",
    title: "当前版本下载统计",
    official: "官方直连",
    github: "GitHub",
    since: "官方统计始于",
    unknown: "统计暂不可用",
    partial: "部分统计暂不可用",
  },
  en: {
    label: "Downloads",
    suffix: "",
    title: "Downloads for this version",
    official: "Official",
    github: "GitHub",
    since: "Official counting since",
    unknown: "Statistics unavailable",
    partial: "Some statistics are unavailable",
  },
  ja: {
    label: "ダウンロード",
    suffix: " 回",
    title: "このバージョンのダウンロード数",
    official: "公式配布",
    github: "GitHub",
    since: "公式集計の開始日",
    unknown: "統計を取得できません",
    partial: "一部の統計を取得できません",
  },
};

export function DownloadCount({
  version,
  lang,
  data,
}: {
  version: string;
  lang: Language;
  data: DownloadCounts | null;
}) {
  const root = useRef<HTMLDetailsElement>(null);
  const text = copy[lang];
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) root.current.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && root.current?.open) {
        root.current.open = false;
        root.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const counts = data?.version === version ? data : null;
  const locale = lang === "zh" ? "zh-CN" : lang;
  const formattedNumber =
    counts?.total == null ? "—" : new Intl.NumberFormat(locale).format(counts.total);
  const number = (value: number | null | undefined) =>
    value == null ? "—" : new Intl.NumberFormat(locale).format(value);
  const sinceDate = counts?.official.since
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
        new Date(counts.official.since),
      )
    : null;
  const title = counts
    ? `${text.official}: ${number(counts.official.count)} · GitHub: ${number(counts.github.count)}${sinceDate ? `\n${text.since} ${sinceDate} UTC` : ""}`
    : text.unknown;
  return (
    <details ref={root} className={styles.counter} data-download-count data-count-version={version}>
      <summary title={title} aria-label={`${text.title}: ${formattedNumber}`}>
        <svg
          aria-hidden="true"
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4" />
        </svg>
        <span data-count-total className={styles.totalLabel}>
          <span>{text.label} </span>
          <strong className={styles.countNumber}>
            {counts?.total == null ? "—" : <SlidingNumber value={counts.total} locale={locale} />}
          </strong>
          {text.suffix && <span>{text.suffix}</span>}
        </span>
      </summary>
      <div className={styles.panel} data-count-details>
        <p className={styles.heading}>{text.title}</p>
        <dl>
          <div>
            <dt>{text.official}</dt>
            <dd data-count-official>{number(counts?.official.count)}</dd>
          </div>
          <div>
            <dt>{text.github}</dt>
            <dd data-count-github>{number(counts?.github.count)}</dd>
          </div>
        </dl>
        {!counts && <p>{text.unknown}</p>}
        {counts?.status === "partial" && <p>{text.partial}</p>}
        {counts?.official.since && (
          <p>
            {text.since} <time dateTime={counts.official.since}>{sinceDate}</time> UTC
          </p>
        )}
      </div>
    </details>
  );
}
