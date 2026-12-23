import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "How Turboism and Turboism Plugin Directory handle OAuth sign-in, session cookies, and submitted plugins.",
  path: "/privacy",
});

export default function Page() {
  return <LegalPage kind="privacy" />;
}
