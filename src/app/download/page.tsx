import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { loadUpdateDocumentResilient } from '@/lib/releases/resilient.mjs';
import { loadChannelDownloadCount } from '@/lib/releases/download-counts.mjs';
import { DownloadPageView } from '@/components/download-page';
import { isLanguage, LANGUAGE_COOKIE, type Language } from '@/lib/i18n';
export const metadata:Metadata={title:'Download Turboism',description:'Official Turboism downloads, stable, beta and nightly channels, and client update feeds',alternates:{canonical:'/download'}};
// Keep the route dynamic for per-request language selection, while sharing verified
// release metadata between requests. Cache keys include the selected channel.
// A 60s TTL bounds how long unavailable/non-published results can be held and
// ensures newly published releases become visible shortly after publication.
const getCachedRelease = unstable_cache(
  async (channel: 'stable'|'beta'|'nightly') => loadUpdateDocumentResilient(channel),
  ['turboism-download-release-v1'],
  { revalidate: 60 },
);
const getCachedChannelCount = unstable_cache(
  async (channel: 'stable'|'beta'|'nightly') => loadChannelDownloadCount(channel),
  ['turboism-channel-downloads-v1'],
  { revalidate: 60 },
);
export default async function DownloadPage({searchParams}:{searchParams:Promise<{channel?:string}>}) {
  const requested=(await searchParams).channel;
  const channel=requested==='beta'||requested==='nightly'?requested:'stable';
  const stored=(await cookies()).get(LANGUAGE_COOKIE)?.value;
  const accept=(await headers()).get('accept-language')?.split(',')[0]?.toLowerCase()??'';
  const initialLocale:Language=isLanguage(stored)?stored:accept.startsWith('zh')?'zh':accept.startsWith('ja')?'ja':accept.startsWith('ko')?'ko':'en';
  const [release, initialCount] = await Promise.all([
    getCachedRelease(channel),
    getCachedChannelCount(channel).catch(() => null),
  ]);
  return <DownloadPageView initial={release} initialLocale={initialLocale} initialCount={initialCount}/>;
}
