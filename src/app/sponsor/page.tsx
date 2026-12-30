import type { Metadata } from "next";
import { MotionProvider } from "@/components/motion/motion-provider";
import { sponsorCopy } from "@/components/sponsor-copy";
import { SponsorPage } from "@/components/sponsor-page";
import { getSharedContributors } from "@/lib/cached-contributors";
import { MAX_VISIBLE_SUPPORTERS, pickRandomContributors } from "@/lib/contributors";
import { resolveRequestLocale } from "@/lib/request-locale";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Sponsor",
  description: "Support the development of Turboism.",
  path: "/sponsor",
});

export default async function Page() {
  const [lang, contributorsResult] = await Promise.all([
    resolveRequestLocale(),
    getSharedContributors(),
  ]);
  const initialTotalSupporters =
    contributorsResult.status === "ready" ? contributorsResult.contributors.length : null;
  const initialSupporters =
    contributorsResult.status === "ready"
      ? pickRandomContributors(contributorsResult.contributors, MAX_VISIBLE_SUPPORTERS)
      : [];

  return (
    <MotionProvider>
      <SponsorPage
        lang={lang}
        copy={sponsorCopy[lang]}
        initialSupporters={initialSupporters}
        initialTotalSupporters={initialTotalSupporters}
      />
    </MotionProvider>
  );
}
