import { unstable_cache } from 'next/cache';
import { hasOwnerAccess } from '@/lib/auth/owner-session.mjs';
import { loadCumulativeDownloadCount } from '@/lib/releases/download-counts.mjs';
import {
  CUMULATIVE_CACHE_REVALIDATE_SECONDS,
  handleCumulativeDownloadsRequest,
} from '@/lib/releases/cumulative-api.mjs';

export const dynamic = 'force-dynamic';

const getCachedCumulative = unstable_cache(
  async () => {
    const total = await loadCumulativeDownloadCount(fetch, undefined, {
      githubToken: process.env.GITHUB_TOKEN,
      cache: 'default',
    });
    if (total === null) {
      throw new Error('Cumulative download count unavailable');
    }
    return total;
  },
  ['turboism-cumulative-downloads-v3'],
  { revalidate: CUMULATIVE_CACHE_REVALIDATE_SECONDS },
);

export async function GET(request: Request): Promise<Response> {
  return handleCumulativeDownloadsRequest(request, {
    hasOwnerAccess,
    getCumulativeCount: getCachedCumulative,
  });
}
