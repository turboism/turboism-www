import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { loadReleaseHistory } from '@/lib/releases/history.mjs';
import { ChangelogPageView, type ChangelogFilter } from '@/components/changelog-page';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Changelog',
  description: 'Live release history and localized release notes for Turboism Stable, Beta, and Nightly builds.',
  path: '/changelog',
});

const getCachedChangelogHistory = unstable_cache(
  async () => loadReleaseHistory(),
  ['turboism-changelog-history-v1'],
  { revalidate: 60 },
);

function parseChannelFilter(value?: string): ChangelogFilter {
  if (value === 'stable' || value === 'beta' || value === 'nightly') {
    return value;
  }
  return 'all';
}

export default async function ChangelogPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const requested = (await searchParams).channel;
  const initialChannel = parseChannelFilter(requested);
  const history = await getCachedChangelogHistory();
  return <ChangelogPageView initialHistory={history} initialChannel={initialChannel} />;
}
