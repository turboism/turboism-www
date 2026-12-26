import type { Metadata } from "next";
import { featuresCopy, getFeatureVideos } from "@/components/features-copy";
import { FeaturesPage } from "@/components/features-page";
import { MotionProvider } from "@/components/motion/motion-provider";
import { resolveRequestLocale } from "@/lib/request-locale";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Features",
  description: "Short demos of what Turboism can do for Live2D Cubism Editor.",
  path: "/features",
});

export default async function Page() {
  const lang = await resolveRequestLocale();
  return (
    <MotionProvider>
      <FeaturesPage lang={lang} copy={featuresCopy[lang]} videos={getFeatureVideos(lang)} />
    </MotionProvider>
  );
}
