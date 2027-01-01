"use client";

import { AnnouncementBanner as BrandAnnouncementBanner } from "@/brand/announcement-banner";
import { useLocale } from "@/components/locale-provider";

export function AnnouncementBanner() {
  const { lang } = useLocale();
  return <BrandAnnouncementBanner locale={lang} />;
}
