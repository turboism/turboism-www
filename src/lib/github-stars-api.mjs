export const GITHUB_STARS_REVALIDATE_SECONDS = 900;
export const GITHUB_REPO_API_URL = "https://api.github.com/repos/turboism/Turboism";

const GITHUB_API_VERSION = "2022-11-28";
const GITHUB_USER_AGENT = "turboism-www";
const GITHUB_ACCEPT_HEADER = "application/vnd.github+json";
const GITHUB_REQUEST_TIMEOUT_MS = 5000;
const SUCCESS_CACHE_CONTROL = "public, max-age=300, s-maxage=900, stale-while-revalidate=3600";
const UNAVAILABLE_CACHE_CONTROL = "public, max-age=60, s-maxage=60";
const CORS_ALLOW_ALL_ORIGIN = "*";

function isValidStarCount(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Fetches the public GitHub repository star count with an optional bearer token. */
export async function loadRepositoryStarCount(
  fetcher = fetch,
  { githubToken, cache = "default", timeoutMs = GITHUB_REQUEST_TIMEOUT_MS } = {},
) {
  const headers = {
    Accept: GITHUB_ACCEPT_HEADER,
    "User-Agent": GITHUB_USER_AGENT,
    "X-GitHub-Api-Version": GITHUB_API_VERSION,
  };
  if (githubToken) {
    headers.Authorization = `Bearer ${githubToken}`;
  }

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetcher(GITHUB_REPO_API_URL, {
      headers,
      cache,
      signal: controller?.signal,
    });
    if (!response || !response.ok) return null;
    const payload = await response.json();
    return isValidStarCount(payload?.stargazers_count) ? payload.stargazers_count : null;
  } catch {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

/** Serves the cached GitHub star count with public CDN caching and cross-subdomain CORS headers. */
export async function handleGitHubStarsRequest({ getStarCount }) {
  let stars = null;
  try {
    const value = await getStarCount();
    stars = isValidStarCount(value) ? value : null;
  } catch {
    stars = null;
  }

  return Response.json(
    { stars },
    {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": CORS_ALLOW_ALL_ORIGIN,
        "Cache-Control": stars !== null ? SUCCESS_CACHE_CONTROL : UNAVAILABLE_CACHE_CONTROL,
      },
    },
  );
}
