"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';

function subscribe(callback: () => void) {
  window.addEventListener('turboism:language', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener('turboism:language', callback);
    window.removeEventListener('storage', callback);
  };
}

const snapshot = () => readStoredLanguage() ?? DEFAULT_LANGUAGE;
const serverSnapshot = () => DEFAULT_LANGUAGE;

export function PageShell({
  children,
  mainClassName = 'flex-1 pt-20',
}: {
  children: ReactNode;
  mainClassName?: string;
}) {
  const lang = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const htmlLang = lang === 'zh' ? 'zh-CN' : lang;

  useEffect(() => {
    document.documentElement.lang = htmlLang;
  }, [htmlLang]);

  function changeLanguage(next: Language) {
    persistLanguage(next);
    window.dispatchEvent(new Event('turboism:language'));
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--tb-paper)]">
      <SiteHeader lang={lang} setLang={changeLanguage} />
      <main className={mainClassName} lang={htmlLang}>
        {children}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
