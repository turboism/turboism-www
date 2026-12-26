import type { Metadata } from "next";
import {
  compactReleaseHistoryForLocale,
  stripReleaseHistoryNotes,
} from "@/lib/releases/history.mjs";
import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { selectReleaseNotes } from "@/lib/releases/release-details.mjs";
import { resolveRequestLocale } from "@/lib/request-locale";
import { CHANGELOG_PAGE_SIZE, changelogCopy } from "@/components/changelog-copy";
import { ChangelogPageView, type PreRenderedReleaseNotes } from "@/components/changelog-page";
import changelogStyles from "@/components/changelog-page.module.css";
import { ReleaseNotes } from "@/components/release-notes";
import { LayoutMotionProvider } from "@/components/motion/layout-motion-provider";
import { buildPageMetadata } from "@/lib/seo";
import { parseChannelFilter, sliceChangelogHistory } from "./batch";

export const metadata: Metadata = buildPageMetadata({
  title: "Changelog",
  description:
    "Live release history and localized release notes for Turboism Stable, Beta, and Nightly builds.",
  path: "/changelog",
});

export default async function ChangelogPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const [{ channel: requested }, locale, history] = await Promise.all([
    searchParams,
    resolveRequestLocale(),
    getSharedReleaseHistory(),
  ]);
  const initialChannel = parseChannelFilter(requested);
  const initialBatch = sliceChangelogHistory(history, {
    channel: initialChannel,
    offset: 0,
    limit: CHANGELOG_PAGE_SIZE,
  });
  const localizedHistory = compactReleaseHistoryForLocale(initialBatch.slicedHistory, locale);
  const renderedNotesByTag: Record<string, PreRenderedReleaseNotes> = {};
  if (localizedHistory.status === "ready") {
    for (const entry of localizedHistory.releases) {
      const selected = selectReleaseNotes(entry, locale);
      const hasNotes = Boolean(selected.text);
      renderedNotesByTag[entry.tag] = {
        content: hasNotes ? (
          <ReleaseNotes
            text={selected.text}
            language={selected.language}
            className={changelogStyles.markdown}
          />
        ) : null,
        language: selected.language,
        fallback: selected.fallback,
        hasNotes,
      };
    }
  }
  const strippedHistory = stripReleaseHistoryNotes(localizedHistory);
  return (
    <LayoutMotionProvider>
      <ChangelogPageView
        locale={locale}
        copy={changelogCopy[locale]}
        initialHistory={strippedHistory}
        renderedNotesByTag={renderedNotesByTag}
        initialChannel={initialChannel}
        initialHistoryLocale={locale}
        initialTotalCount={initialBatch.totalCount}
      />
    </LayoutMotionProvider>
  );
}
