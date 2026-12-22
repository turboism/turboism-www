'use client';
import { Hero } from '@/components/hero';
import { useLocale } from '@/components/locale-provider';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export default function HomePage() {
  const { lang, setLang } = useLocale();
  return <div className="tb-homepage flex min-h-screen w-full flex-col"><SiteHeader lang={lang} setLang={setLang}/><main className="flex flex-1 flex-col pt-20"><Hero lang={lang}/></main><SiteFooter lang={lang}/></div>;
}
