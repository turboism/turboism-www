'use client';

import { Hero } from '@/components/hero';
import { useLocale } from '@/components/locale-provider';
import { MarketingViewportShell } from '@/components/marketing-viewport-shell';

export default function HomePage() {
  const { lang, setLang } = useLocale();
  return (
    <MarketingViewportShell lang={lang} onLanguageChange={setLang} className="tb-homepage">
      <Hero lang={lang} />
    </MarketingViewportShell>
  );
}
