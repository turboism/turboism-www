"use client";

import type { ReactNode } from "react";
import { useLocale } from "@/components/locale-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { toHtmlLang } from "@/lib/i18n";

export function PageShell({
  children,
  mainClassName = "flex-1 pt-20",
}: {
  children: ReactNode;
  mainClassName?: string;
}) {
  const { lang, setLang } = useLocale();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--tb-paper)]">
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={mainClassName} lang={toHtmlLang(lang)}>
        {children}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
