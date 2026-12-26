"use client";
import { usePathname } from "next/navigation";
import { BrandHeader, BrandLanguage } from "@/brand/shell";
import type { Language } from "@/lib/i18n";
export function SiteHeader({
  lang,
  setLang,
}: {
  lang: Language;
  setLang: (language: Language) => void;
}) {
  const pathname = usePathname();
  return (
    <BrandHeader
      active={
        pathname === "/"
          ? "home"
          : pathname === "/features"
            ? "features"
            : pathname === "/about"
              ? "about"
              : pathname === "/sponsor"
                ? "sponsor"
                : pathname === "/download"
                  ? "download"
                  : pathname === "/changelog"
                    ? "changelog"
                    : undefined
      }
      locale={lang}
      languageControl={<BrandLanguage locale={lang} onChange={setLang} />}
    />
  );
}
