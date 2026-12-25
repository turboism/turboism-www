"use client";

import { BrandFooter } from "@/brand/shell";
import type { Language } from "@/lib/i18n";

export function SiteFooter({ lang }: { lang: Language }) {
  return <BrandFooter locale={lang} />;
}
