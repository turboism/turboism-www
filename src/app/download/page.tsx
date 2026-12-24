import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { loadUpdateDocumentResilient } from '@/lib/releases/resilient.mjs';
import { loadReleaseHistory } from '@/lib/releases/history.mjs';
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
const getCachedReleaseHistory = unstable_cache(
  async () => {
    const history = await loadReleaseHistory();
    if (history.status !== 'ready') return history;
    const perChannel = { stable: 0, beta: 0 };
    const compact = [];
    for (const item of history.releases) {
      if (item.channel !== 'stable' && item.channel !== 'beta') continue;
      if (perChannel[item.channel] >= 11) continue;
      perChannel[item.channel] += 1;
      compact.push({
        version: item.version,
        tag: item.tag,
        channel: item.channel,
        name: item.name,
        publishedAt: item.publishedAt,
        buildNumber: item.buildNumber,
        sourceRevision: item.sourceRevision,
        githubReleaseUrl: item.githubReleaseUrl,
        notes: '',
        compatibility: null,
        installer: item.installer,
        portable: item.portable,
      });
    }
    return { ...history, releases: compact };
  },
  ['turboism-download-history-v2'],
  { revalidate: 60 },
);
export default async function DownloadPage({searchParams}:{searchParams:Promise<{channel?:string}>}) {
  const requested=(await searchParams).channel;
  const channel=requested === 'beta' ? requested : 'stable';
  // Statistics are owner-only. Visitors never receive the numbers and never request them.
  const showDownloadCounts=hasOwnerAccess({cookieHeader:(await headers()).get('cookie')});
  const [release, history] = await Promise.all([
    getCachedRelease(channel),
    getCachedReleaseHistory(),
  ]);
  return (
    <LayoutMotionProvider>
      <DownloadPageView initial={release} initialHistory={history} initialCumulative={null} showDownloadCounts={showDownloadCounts}/>
    </LayoutMotionProvider>
  );
}
