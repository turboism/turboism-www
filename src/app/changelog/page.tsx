import type { Metadata } from "next";
import { compactReleaseHistoryForLocale } from "@/lib/releases/history.mjs";
import { getSharedReleaseHistory } from "@/lib/releases/cached-history";
import { resolveRequestLocale } from "@/lib/request-locale";
import { ChangelogPageView, type ChangelogFilter } from "@/components/changelog-page";
import { LayoutMotionProvider } from "@/components/motion/layout-motion-provider";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Changelog",
  description:
    "Live release history and localized release notes for Turboism Stable, Beta, and Nightly builds.",
  path: "/changelog",
});

function parseChannelFilter(value?: string): ChangelogFilter {
  if (value === "stable" || value === "beta" || value === "nightly") {
    return value;
  }
  return "all";
}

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
  const localizedHistory = compactReleaseHistoryForLocale(history, locale);
  return (
    <LayoutMotionProvider>
      <ChangelogPageView
        initialHistory={localizedHistory}
        initialChannel={initialChannel}
        initialHistoryLocale={locale}
      />
    </LayoutMotionProvider>
  );
}
