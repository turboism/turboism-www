export const GITHUB_STARS_REVALIDATE_SECONDS: number;
export const GITHUB_REPO_API_URL: string;

export function loadRepositoryStarCount(
  fetcher?: typeof fetch,
  options?: {
    githubToken?: string;
    cache?: RequestCache;
    timeoutMs?: number;
  },
): Promise<number | null>;

export function handleGitHubStarsRequest(options: {
  getStarCount: () => Promise<number | null>;
}): Promise<Response>;
