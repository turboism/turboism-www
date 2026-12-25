"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/components/locale-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { Language } from "@/lib/i18n";
import styles from "./marketing-viewport-shell.module.css";

const skipLabels: Record<Language, string> = {
  en: "Skip to main content",
  zh: "跳至正文内容",
  ja: "メインコンテンツへスキップ",
  ko: "본문으로 바로가기",
};

export interface MarketingViewportShellProps {
  lang: Language;
  onLanguageChange?: (language: Language) => void;
  className?: string;
  mainClassName?: string;
  children: ReactNode;
}

/**
 * Shared fluid viewport shell for marketing routes (`/` and `/sponsor`).
 * Fills at least one full viewport height with a bottom-aligned footer while
 * preserving normal vertical document scrolling on zoomed or short viewports.
 */
export function MarketingViewportShell({
  lang,
  onLanguageChange,
  className,
  mainClassName,
  children,
}: MarketingViewportShellProps) {
  const { setLang } = useLocale();
  const handleLanguageChange = onLanguageChange ?? setLang;
  const shellClassName = [styles.shell, "tb-marketing-shell", className].filter(Boolean).join(" ");
  const contentClassName = [styles.main, mainClassName].filter(Boolean).join(" ");

  return (
    <div className={shellClassName}>
      <a href="#main-content" className={styles.skipLink}>
        {skipLabels[lang]}
      </a>
      <SiteHeader lang={lang} setLang={handleLanguageChange} />
      <main id="main-content" tabIndex={-1} className={contentClassName}>
        {children}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
