import { projectDownloadReleaseHistory } from "./history.mjs";

export const DOWNLOAD_HISTORY_READY_CACHE_CONTROL =
  "public, s-maxage=300, stale-while-revalidate=60";
export const DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL = "no-store";

function createUnavailablePayload(fetchedAt) {
  return {
    status: "unavailable",
    releases: [],
    fetchedAt: typeof fetchedAt === "string" && fetchedAt ? fetchedAt : new Date().toISOString(),
  };
}

/**
 * Serves the compact projected release history used by `/download` on demand.
 * Reuses the shared release-history cache and never throws unhandled errors.
 */
export async function handleDownloadHistoryRequest({
  getReleaseHistory,
  projectHistory = projectDownloadReleaseHistory,
}) {
  let rawHistory = null;
  try {
    rawHistory = await getReleaseHistory();
  } catch {
    return Response.json(createUnavailablePayload(), {
      status: 200,
      headers: {
        "Cache-Control": DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL,
      },
    });
  }

  const projected = projectHistory(rawHistory);
  if (
    projected &&
    projected.status === "ready" &&
    Array.isArray(projected.releases) &&
    typeof projected.fetchedAt === "string"
  ) {
    return Response.json(projected, {
      status: 200,
      headers: {
        "Cache-Control": DOWNLOAD_HISTORY_READY_CACHE_CONTROL,
      },
    });
  }

  return Response.json(createUnavailablePayload(projected?.fetchedAt ?? rawHistory?.fetchedAt), {
    status: 200,
    headers: {
      "Cache-Control": DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL,
    },
  });
}
