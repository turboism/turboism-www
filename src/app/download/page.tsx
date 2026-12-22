import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { loadUpdateDocumentResilient } from '@/lib/releases/resilient.mjs';
import { hasOwnerAccess } from '@/lib/auth/owner-session.mjs';
import { DownloadPageView } from '@/components/download-page';
import { resolveRequestLocale } from '@/lib/request-locale';
export const metadata:Metadata={title:{absolute:'Download Turboism'},description:'Official Turboism downloads, stable and beta channels, and client update feeds',alternates:{canonical:'/download'}};
// Keep the route dynamic for per-request language selection, while sharing verified
// release metadata between requests. Cache keys include the selected channel.
// A 60s TTL bounds how long unavailable/non-published results can be held and
// ensures newly published releases become visible shortly after publication.
const getCachedRelease = unstable_cache(
  async (channel: 'stable'|'beta') => loadUpdateDocumentResilient(channel),
  ['turboism-download-release-v1'],
  { revalidate: 60 },
);
export default async function DownloadPage({searchParams}:{searchParams:Promise<{channel?:string}>}) {
  const requested=(await searchParams).channel;
  const channel=requested === 'beta' ? requested : 'stable';
  const initialLocale = await resolveRequestLocale();
  // Statistics are owner-only. Visitors never receive the numbers and never request them.
  const showDownloadCounts=hasOwnerAccess({cookieHeader:(await headers()).get('cookie')});
  const release = await getCachedRelease(channel);
  return <DownloadPageView initial={release} initialLocale={initialLocale} initialCumulative={null} showDownloadCounts={showDownloadCounts}/>;
}
