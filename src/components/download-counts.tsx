'use client';

import { useEffect, useRef, useState } from 'react';
import type { Language } from '@/lib/i18n';
import { loadDownloadCounts, type DownloadCounts } from '@/lib/releases/download-counts.mjs';
import styles from './download-counts.module.css';

const copy = {
  zh: { label: '下载', suffix: ' 次', title: '当前版本下载统计', official: '官方直连', github: 'GitHub',
    note: '仅统计安装器与压缩包的下载请求，不代表独立用户或下载完成数',
    since: '官方统计始于', history: '此前的官方直连次数未补录',
    policy: '官方重复请求按 30 分钟窗口去重；GitHub 使用平台统计口径', unknown: '统计暂不可用，不影响下载', partial: '部分来源暂不可用，暂不显示合计' },
  en: { label: 'Downloads', suffix: '', title: 'Downloads for this version', official: 'Official', github: 'GitHub',
    note: 'Installer and archive requests only; not unique users or completed downloads',
    since: 'Official counting since', history: 'Earlier official downloads are not backfilled',
    policy: 'Official retries are grouped within 30 minutes; GitHub uses its own metric', unknown: 'Statistics unavailable; downloads still work', partial: 'A source is unavailable; the total is unknown' },
  ja: { label: 'ダウンロード', suffix: ' 回', title: 'このバージョンのダウンロード数', official: '公式配布', github: 'GitHub',
    note: 'インストーラーとアーカイブへのリクエスト数です。ユーザー数や完了数ではありません',
    since: '公式集計の開始日', history: '開始前の公式ダウンロード数は含みません',
    policy: '公式の重複リクエストは 30 分間でまとめ、GitHub はプラットフォームの集計を使用します', unknown: '統計を取得できません。ダウンロードは可能です', partial: '一部の配布元を取得できないため、合計は未表示です' },
};

export function DownloadCount({ version, lang }: { version: string; lang: Language }) {
  const [data, setData] = useState<DownloadCounts | null>(null);
  const root = useRef<HTMLDetailsElement>(null);
  const text = copy[lang];
  useEffect(() => {
    const controller = new AbortController();
    void loadDownloadCounts(version, fetch, controller.signal).then(value => {
      if (!controller.signal.aborted) setData(value);
    });
    return () => controller.abort();
  }, [version]);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) root.current.open = false; };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && root.current?.open) {
        root.current.open = false; root.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  const counts = data?.version === version ? data : null;
  const locale = lang === 'zh' ? 'zh-CN' : lang;
  const number = (value: number | null | undefined) => value == null ? '—' : new Intl.NumberFormat(locale).format(value);
  const summary = `${text.label} ${number(counts?.total)}${text.suffix}`;
  const title = counts ? `${text.official}: ${number(counts.official.count)} · GitHub: ${number(counts.github.count)}\n${text.note}` : text.unknown;
  return <details ref={root} className={styles.counter} data-download-count data-count-version={version}>
    <summary title={title} aria-label={`${text.title}: ${number(counts?.total)}`}>
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4"/></svg>
      <span data-count-total>{summary}</span>
    </summary>
    <div className={styles.panel} data-count-details>
      <p className={styles.heading}>{text.title}</p>
      <dl><div><dt>{text.official}</dt><dd data-count-official>{number(counts?.official.count)}</dd></div><div><dt>{text.github}</dt><dd data-count-github>{number(counts?.github.count)}</dd></div></dl>
      {!counts && <p>{text.unknown}</p>}
      {counts?.status === 'partial' && <p>{text.partial}</p>}
      <p>{text.note}</p>
      {counts?.official.since && <p>{text.since} <time dateTime={counts.official.since}>{new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(counts.official.since))}</time> UTC<br/>{text.history}</p>}
      <p>{text.policy}</p>
    </div>
  </details>;
}
