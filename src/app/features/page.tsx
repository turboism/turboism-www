import type { Metadata } from "next";
import { FeaturesPage } from "@/components/features-page";
import { MotionProvider } from "@/components/motion/motion-provider";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Features",
  description: "Short demos of what Turboism can do for Live2D Cubism Editor.",
  path: "/features",
});

export default function Page() {
  return (
    <MotionProvider>
      <FeaturesPage />
    </MotionProvider>
  );
}
