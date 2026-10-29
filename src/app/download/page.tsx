import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { loadUpdateDocumentResilient } from '@/lib/releases/resilient.mjs';
import { DownloadPageView } from '@/components/download-page';
import { isLanguage, LANGUAGE_COOKIE, type Language } from '@/lib/i18n';
export const metadata:Metadata={title:'Download Turboism',description:'Official Turboism downloads, stable, beta and nightly channels, and client update feeds',alternates:{canonical:'/download'}};
export const dynamic='force-dynamic';
export default async function DownloadPage({searchParams}:{searchParams:Promise<{channel?:string}>}) {
  const requested=(await searchParams).channel;
  const channel=requested==='beta'||requested==='nightly'?requested:'stable';
  const stored=(await cookies()).get(LANGUAGE_COOKIE)?.value;
  const accept=(await headers()).get('accept-language')?.split(',')[0]?.toLowerCase()??'';
  const initialLocale:Language=isLanguage(stored)?stored:accept.startsWith('zh')?'zh':accept.startsWith('ja')?'ja':accept.startsWith('ko')?'ko':'en';
  return <DownloadPageView initial={await loadUpdateDocumentResilient(channel)} initialLocale={initialLocale}/>;
}
