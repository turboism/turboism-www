import type { Metadata } from 'next';
import { brandFontVariables } from '@/brand/fonts';
import './globals.css';
import '@/brand/brand.css';
import '@/brand/typography.css';
import './violet-home.css';
import './violet-typography.css';
import { AnnouncementBanner } from '@/components/announcement-banner';
import { LocaleProvider } from '@/components/locale-provider';
import { MotionProvider } from '@/components/motion/motion-provider';
import { siteConfig } from '@/data/site';
import { toHtmlLang } from '@/lib/i18n';
import { resolveRequestLocale } from '@/lib/request-locale';

const buildId = process.env.NEXT_PUBLIC_BUILD_ID;

export const metadata: Metadata = {
  metadataBase: new URL('https://turboism.dev'),
  title: {
    default: siteConfig.name,
    template: '%s · Turboism',
  },
  description: siteConfig.description,
  alternates: { canonical: '/' },
  ...(buildId ? { other: { 'turboism-build': buildId } } : {}),
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const initialLocale = await resolveRequestLocale();
  return (
    <html lang={toHtmlLang(initialLocale)} className={`${brandFontVariables} h-full antialiased`}>
      <body className="relative flex min-h-full flex-col">
        <LocaleProvider initialLocale={initialLocale}>
          <MotionProvider>
            <AnnouncementBanner />
            {children}
          </MotionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
