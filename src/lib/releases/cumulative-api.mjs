import { hasOwnerAccess as defaultHasOwnerAccess } from '../auth/owner-session.mjs';

export const CUMULATIVE_CACHE_REVALIDATE_SECONDS = 900;

export const PRIVATE_NO_STORE_HEADERS = Object.freeze({
  'Cache-Control': 'private, no-store, max-age=0',
  Vary: 'Cookie',
});

function isValidTotal(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/**
 * Serves cached cumulative download counts strictly to verified owner sessions.
 * Fails closed with HTTP 404 before invoking any upstream or cache loader.
 */
export async function handleCumulativeDownloadsRequest(
  request,
  {
    getCumulativeCount,
    hasOwnerAccess = defaultHasOwnerAccess,
    env = process.env,
    nowMs,
  },
) {
  const cookieHeader = request?.headers?.get?.('cookie') ?? null;
  if (!hasOwnerAccess({ cookieHeader, env, nowMs })) {
    return new Response(null, {
      status: 404,
      headers: PRIVATE_NO_STORE_HEADERS,
    });
  }

  let total = null;
  try {
    const value = await getCumulativeCount();
    total = isValidTotal(value) ? value : null;
  } catch {
    total = null;
  }

  return Response.json(
    { total },
    {
      status: 200,
      headers: PRIVATE_NO_STORE_HEADERS,
    },
  );
}
