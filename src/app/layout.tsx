import type { Metadata } from 'next';
import { brandFontVariables } from '@/brand/fonts';
import './globals.css';
import '@/brand/brand.css';
import '@/brand/typography.css';
import './violet-home.css';
import './violet-typography.css';
import { AnnouncementBanner } from '@/components/announcement-banner';
import { LocaleProvider } from '@/components/locale-provider';
import { siteConfig } from '@/data/site';
import { toHtmlLang } from '@/lib/i18n';
import { resolveRequestLocale } from '@/lib/request-locale';

export const metadata: Metadata = {
  metadataBase: new URL('https://turboism.dev'),
  title: {
    default: siteConfig.name,
    template: '%s · Turboism',
  },
  description: siteConfig.description,
  alternates: { canonical: '/' },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const initialLocale = await resolveRequestLocale();
  return (
    <html lang={toHtmlLang(initialLocale)} className={`${brandFontVariables} h-full antialiased`}>
      <body className="relative flex min-h-full flex-col">
        <LocaleProvider initialLocale={initialLocale}>
          <AnnouncementBanner />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
