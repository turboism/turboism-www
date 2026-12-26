import type { Metadata } from "next";
import { aboutCopy } from "@/components/about-copy";
import { AboutPage } from "@/components/about-page";
import { MotionProvider } from "@/components/motion/motion-provider";
import { resolveRequestLocale } from "@/lib/request-locale";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About",
  description: "What Turboism is and how it extends Live2D Cubism Editor.",
  path: "/about",
});

export default async function Page() {
  const lang = await resolveRequestLocale();
  return (
    <MotionProvider>
      <AboutPage lang={lang} copy={aboutCopy[lang]} />
    </MotionProvider>
  );
}
