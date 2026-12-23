import { unstable_cache } from 'next/cache';
import {
  GITHUB_STARS_REVALIDATE_SECONDS,
  handleGitHubStarsRequest,
  loadRepositoryStarCount,
} from '@/lib/github-stars-api.mjs';

export const dynamic = 'force-dynamic';

const GITHUB_STARS_CACHE_KEY = ['turboism-github-stars-v1'];

const getCachedStarCount = unstable_cache(
  async () => {
    const stars = await loadRepositoryStarCount(fetch, {
      githubToken: process.env.GITHUB_TOKEN,
      cache: 'default',
    });
    if (stars === null) {
      throw new Error('GitHub star count unavailable');
    }
    return stars;
  },
  GITHUB_STARS_CACHE_KEY,
  { revalidate: GITHUB_STARS_REVALIDATE_SECONDS },
);

export async function GET(): Promise<Response> {
  return handleGitHubStarsRequest({
    getStarCount: getCachedStarCount,
  });
}
