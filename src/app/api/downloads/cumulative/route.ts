import { unstable_cache } from "next/cache";
import { hasOwnerAccess } from "@/lib/auth/owner-session.mjs";
import {
  DEFAULT_ACTIVE_VERSION_WINDOW,
  loadCumulativeDownloadCount,
  type CachedReleasePage,
  type CachedVersionStatistics,
  type VersionStatisticsCache,
} from "@/lib/releases/download-counts.mjs";
import {
  CUMULATIVE_CACHE_REVALIDATE_SECONDS,
  handleCumulativeDownloadsRequest,
} from "@/lib/releases/cumulative-api.mjs";

export const dynamic = "force-dynamic";

const HISTORICAL_VERSION_CACHE_REVALIDATE_SECONDS = 86_400;
const staleVersionSnapshots = new Map<string, CachedVersionStatistics>();
const releasePageCache = new Map<number, CachedReleasePage>();

const tieredVersionCache: VersionStatisticsCache = {
  async getOrLoad(version, tier, loader) {
    const revalidate =
      tier === "historical"
        ? HISTORICAL_VERSION_CACHE_REVALIDATE_SECONDS
        : CUMULATIVE_CACHE_REVALIDATE_SECONDS;
    const getCachedVersion = unstable_cache(
      async () => loader(),
      ["turboism-download-version-stats-v1", tier, version],
      { revalidate },
    );
    return getCachedVersion();
  },
  getStale(version) {
    return staleVersionSnapshots.get(version) ?? null;
  },
  setStale(version, snapshot) {
    staleVersionSnapshots.set(version, snapshot);
  },
};

const getCachedCumulative = unstable_cache(
  async () => {
    const total = await loadCumulativeDownloadCount(fetch, undefined, {
      githubToken: process.env.GITHUB_TOKEN,
      cache: "default",
      activeWindowSize: DEFAULT_ACTIVE_VERSION_WINDOW,
      versionCache: tieredVersionCache,
      releasePageCache,
    });
    if (total === null) {
      throw new Error("Cumulative download count unavailable");
    }
    return total;
  },
  ["turboism-cumulative-downloads-v3"],
  { revalidate: CUMULATIVE_CACHE_REVALIDATE_SECONDS },
);

export async function GET(request: Request): Promise<Response> {
  return handleCumulativeDownloadsRequest(request, {
    hasOwnerAccess,
    getCumulativeCount: getCachedCumulative,
  });
}
