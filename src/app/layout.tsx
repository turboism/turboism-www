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
import { DEFAULT_LANGUAGE, LOCALE_SYNC_SCRIPT, toHtmlLang } from '@/lib/i18n';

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang={toHtmlLang(DEFAULT_LANGUAGE)}
      suppressHydrationWarning
      className={`${brandFontVariables} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOCALE_SYNC_SCRIPT }} />
      </head>
      <body className="relative flex min-h-full flex-col">
        <LocaleProvider>
          <MotionProvider>
            <AnnouncementBanner />
            {children}
          </MotionProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
