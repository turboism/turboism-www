import type { Metadata } from "next";
import { MotionProvider } from "@/components/motion/motion-provider";
import { sponsorCopy } from "@/components/sponsor-copy";
import { SponsorPage } from "@/components/sponsor-page";
import { resolveRequestLocale } from "@/lib/request-locale";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Sponsor",
  description: "Support the development of Turboism.",
  path: "/sponsor",
});

export default async function Page() {
  const lang = await resolveRequestLocale();
  return (
    <MotionProvider>
      <SponsorPage lang={lang} copy={sponsorCopy[lang]} />
    </MotionProvider>
  );
}
