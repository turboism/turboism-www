import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { loadUpdateDocumentResilient } from '@/lib/releases/resilient.mjs';
import { projectDownloadReleaseHistory } from '@/lib/releases/history.mjs';
import { getSharedReleaseHistory } from '@/lib/releases/cached-history';
import { hasOwnerAccess } from '@/lib/auth/owner-session.mjs';
import { DownloadPageView } from '@/components/download-page';
import { LayoutMotionProvider } from '@/components/motion/layout-motion-provider';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Download Turboism',
  description: 'Official Turboism downloads, stable and beta channels, and client update feeds.',
  path: '/download',
  absoluteTitle: true,
});
// Keep the route dynamic for channel selection and owner session checks, while sharing
// verified release metadata between requests. Cache keys include the selected channel.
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
  // Statistics are owner-only. Visitors never receive the numbers and never request them.
  const showDownloadCounts=hasOwnerAccess({cookieHeader:(await headers()).get('cookie')});
  const [release, rawHistory] = await Promise.all([
    getCachedRelease(channel),
    getSharedReleaseHistory(),
  ]);
  const history = projectDownloadReleaseHistory(rawHistory);
  return (
    <LayoutMotionProvider>
      <DownloadPageView initial={release} initialHistory={history} initialCumulative={null} showDownloadCounts={showDownloadCounts}/>
    </LayoutMotionProvider>
  );
}
