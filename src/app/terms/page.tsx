import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { resolveRequestLocale } from "@/lib/request-locale";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Service",
  description:
    "Terms governing use of Turboism, third-party plugin submissions, automated preflight scans, community reviews, and publisher pages on Turboism Plugin Directory.",
  path: "/terms",
});

export default async function Page() {
  const lang = await resolveRequestLocale();
  return <LegalPage kind="terms" lang={lang} />;
}
