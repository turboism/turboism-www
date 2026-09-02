"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { siteConfig } from "@/data/site";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThanksStarLink } from "@/components/thanks-star-link";
import { Language, translations } from "@/lib/i18n";

export function SiteHeader({ lang, setLang }: { lang: Language, setLang: (l: Language) => void }) {
  const [open, setOpen] = useState(false);
  const t = translations[lang].nav;

  const navItems = [
    { title: t.home, href: "/", current: true },
    { title: t.docs, href: siteConfig.links.docs },
    { title: "SDK", href: `${siteConfig.links.docs}/api/sdk/index.html` },
    { title: t.plugins, href: siteConfig.links.plugins },
    { title: t.learn, href: siteConfig.links.learn },
    { title: t.chat, href: siteConfig.links.chat },
    { title: t.download, href: "/download" },
    { title: t.github, href: siteConfig.links.github },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-50 transition-all duration-300 bg-white/40 backdrop-blur-md border-b border-white/20">
      <div className="flex h-20 w-full items-center pl-4 pr-6">
        <div className="flex shrink-0 items-center">
          <Link href="/" className="flex shrink-0 items-center font-sans text-2xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-amber-400 bg-clip-text text-transparent">
            Turboism
          </Link>
          <ThanksStarLink />
        </div>
        
        <nav className="hidden min-w-0 flex-1 items-center justify-center gap-5 md:flex lg:gap-6">
          {navItems.map((item) => (
            <a
              key={item.title}
              href={item.href}
              className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors"
            >
              {item.title}
            </a>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center justify-end md:flex">
          <LanguageSwitcher language={lang} onLanguageChange={setLang} />
        </div>

        <button
          aria-expanded={open}
          aria-label="Toggle navigation"
          className="md:hidden ml-auto flex items-center justify-center h-10 w-10 text-slate-500 hover:bg-slate-50/50 rounded-lg"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      
      {open && (
        <div className="md:hidden border-t border-white/20 bg-white/80 backdrop-blur-xl px-6 py-6 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-4">
             {navItems.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  className="text-lg font-medium text-slate-700 hover:text-blue-600"
                >
                  {item.title}
                </a>
              ))}
              <div className="h-px bg-slate-200/50 my-2"></div>
              <LanguageSwitcher language={lang} onLanguageChange={setLang} />
          </nav>
        </div>
      )}
    </header>
  );
}
