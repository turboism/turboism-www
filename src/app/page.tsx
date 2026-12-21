'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { Hero } from '@/components/hero';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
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
  return <div className="tb-homepage flex min-h-screen w-full flex-col"><SiteHeader lang={lang} setLang={changeLanguage}/><main className="flex flex-1 flex-col pt-20"><Hero lang={lang}/></main><SiteFooter lang={lang}/></div>;
}
