import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { buildChangelogRssXml, RSS_CACHE_CONTROL, RSS_CONTENT_TYPE } from "../rss";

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

  const { searchParams } = new URL(request.url);
  const xml = buildChangelogRssXml(history, {
    channel: searchParams.get("channel"),
    lang: searchParams.get("lang"),
  });

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": RSS_CONTENT_TYPE,
      "Cache-Control": RSS_CACHE_CONTROL,
    },
  });
}
