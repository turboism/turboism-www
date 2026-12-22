'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { Hero } from '@/components/hero';
import { MarketingViewportShell } from '@/components/marketing-viewport-shell';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
function subscribe(callback: () => void) {
  window.addEventListener('turboism:language', callback);
  window.addEventListener('storage', callback);
  return () => { window.removeEventListener('turboism:language', callback); window.removeEventListener('storage', callback); };
}
const snapshot = () => readStoredLanguage() ?? DEFAULT_LANGUAGE;
const serverSnapshot = () => DEFAULT_LANGUAGE;
export default function HomePage() {
  const lang = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; }, [lang]);
  function changeLanguage(next: Language) { persistLanguage(next); window.dispatchEvent(new Event('turboism:language')); }
  return (
    <MarketingViewportShell lang={lang} onLanguageChange={changeLanguage} className="tb-homepage">
      <Hero lang={lang} />
    </MarketingViewportShell>
  );
}
