import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { projectDownloadReleaseHistory } from "@/lib/releases/history.mjs";
import { handleDownloadHistoryRequest } from "@/lib/releases/history-api.mjs";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return handleDownloadHistoryRequest({
    getReleaseHistory: getSharedReleaseHistory,
    projectHistory: projectDownloadReleaseHistory,
  });
}
