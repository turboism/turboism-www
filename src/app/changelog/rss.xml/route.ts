import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { createChangelogRssResponse } from "../rss";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const history = await getSharedReleaseHistory();

  if (history.status !== "ready") {
    return new Response("Release history is temporarily unavailable.", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  return createChangelogRssResponse(request, history);
}
