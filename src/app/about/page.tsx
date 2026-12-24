import type { Metadata } from "next";
import { AboutPage } from "@/components/about-page";
import { MotionProvider } from "@/components/motion/motion-provider";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About",
  description: "What Turboism is and how it extends Live2D Cubism Editor.",
  path: "/about",
});

export default function Page() {
  return (
    <MotionProvider>
      <AboutPage />
    </MotionProvider>
  );
}
