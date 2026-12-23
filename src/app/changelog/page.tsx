import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { compactReleaseHistoryForLocale, loadReleaseHistory } from '@/lib/releases/history.mjs';
import { resolveRequestLocale } from '@/lib/request-locale';
import { ChangelogPageView, type ChangelogFilter } from '@/components/changelog-page';

export const metadata: Metadata = {
  title: 'Changelog',
  description: 'Live release history and localized release notes for Turboism Stable, Beta, and Nightly builds.',
  alternates: { canonical: '/changelog' },
};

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
  const [{ channel: requested }, locale, history] = await Promise.all([
    searchParams,
    resolveRequestLocale(),
    getCachedChangelogHistory(),
  ]);
  const initialChannel = parseChannelFilter(requested);
  const localizedHistory = compactReleaseHistoryForLocale(history, locale);
  return <ChangelogPageView initialHistory={localizedHistory} initialChannel={initialChannel} />;
}
