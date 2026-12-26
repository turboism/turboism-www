import type { Metadata } from "next";
import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { loadUpdateDocumentResilient } from "@/lib/releases/resilient.mjs";
import { projectDownloadReleaseHistory } from "@/lib/releases/history.mjs";
import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { compactUpdateDocumentForLocale } from "@/lib/releases/release-details.mjs";
import { hasOwnerAccess } from "@/lib/auth/owner-session.mjs";
import { resolveRequestLocale } from "@/lib/request-locale";
import { DownloadPageView } from "@/components/download-page";
import { downloadCopy } from "@/components/download-copy";
import downloadStyles from "@/components/download-page.module.css";
import { ReleaseNotes } from "@/components/release-notes";
import { LayoutMotionProvider } from "@/components/motion/layout-motion-provider";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Download Turboism",
  description: "Official Turboism downloads, stable and beta channels, and client update feeds.",
  path: "/download",
  absoluteTitle: true,
});
// Keep the route dynamic for channel selection and owner session checks, while sharing
// verified release metadata between requests. Cache keys include the selected channel.
// A 60s TTL bounds how long unavailable/non-published results can be held and
// ensures newly published releases become visible shortly after publication.
const getCachedRelease = unstable_cache(
  async (channel: "stable" | "beta") => loadUpdateDocumentResilient(channel),
  ["turboism-download-release-v1"],
  { revalidate: 60 },
);
export default async function DownloadPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const requested = (await searchParams).channel;
  const channel=requested === 'beta' ? requested : 'stable';
  const [locale, rawRelease, rawHistory, requestHeaders] = await Promise.all([
    resolveRequestLocale(),
    getCachedRelease(channel),
    getSharedReleaseHistory(),
    headers(),
  ]);
  // Statistics are owner-only. Visitors never receive the numbers and never request them.
  const showDownloadCounts = hasOwnerAccess({cookieHeader: requestHeaders.get("cookie")});
  const { document: release, notes } = compactUpdateDocumentForLocale(rawRelease, locale);
  const history = projectDownloadReleaseHistory(rawHistory);
  const renderedReleaseNotes = notes?.hasNotes ? (
    <ReleaseNotes
      text={notes.text}
      language={notes.language}
      className={downloadStyles.markdown}
    />
  ) : null;
  const releaseNotesMeta = notes
    ? {
        language: notes.language,
        fallback: notes.fallback,
        hasNotes: notes.hasNotes,
      }
    : null;
  return (
    <LayoutMotionProvider>
      <DownloadPageView
        locale={locale}
        copy={downloadCopy[locale]}
        initial={release}
        releaseNotes={renderedReleaseNotes}
        releaseNotesMeta={releaseNotesMeta}
        initialHistory={history}
        initialCumulative={null}
        showDownloadCounts={showDownloadCounts}
      />
    </LayoutMotionProvider>
  );
}
