'use client';
import type {Language} from '@/lib/i18n';
import type {FileDownloadCount} from '@/lib/releases/download-counts.mjs';
const copy={zh:['下载',' 次'],en:['Downloads',''],ja:['ダウンロード',' 回'],ko:['다운로드','회']};
export function FileDownloadCountLabel({data,lang}:{data:FileDownloadCount|null;lang:Language}) {
  const n=data?.total==null?'—':new Intl.NumberFormat(lang==='zh'?'zh-CN':lang).format(data.total);
  return <span data-file-download-count data-file-count-value={data?.total??'unknown'}>{copy[lang][0]} {n}{copy[lang][1]}</span>;
}
