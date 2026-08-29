"use client";

import { useEffect, useState } from "react";
import { Hero } from "@/components/hero";
import {
  DEFAULT_LANGUAGE,
  Language,
  persistLanguage,
  readStoredLanguage,
} from "@/lib/i18n";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function HomePage() {
  const [lang, setLang] = useState<Language>(() => readStoredLanguage() ?? DEFAULT_LANGUAGE);

  useEffect(() => {
    const storedLanguage = readStoredLanguage();
    if (storedLanguage) persistLanguage(storedLanguage);
  }, []);

  function changeLanguage(language: Language) {
    setLang(language);
    persistLanguage(language);
  }

  return (
    <div className="flex flex-col min-h-screen w-full bg-white relative overflow-x-clip">
      <div className="sacred-texture" />
      <div className="relative z-10 flex flex-col min-h-screen">
        <SiteHeader lang={lang} setLang={changeLanguage} />
        {/* Adjusted padding to center the content cleanly in viewport minus header & footer heights */}
        <main className="flex-1 flex flex-col justify-center pt-24">
          <Hero lang={lang} />
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
