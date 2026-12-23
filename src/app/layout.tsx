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
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_ROBOTS,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  TITLE_TEMPLATE,
  buildSiteJsonLd,
} from '@/lib/seo';

const buildId = process.env.NEXT_PUBLIC_BUILD_ID;
const siteJsonLd = JSON.stringify(buildSiteJsonLd());

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_NAME,
    template: TITLE_TEMPLATE,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [...SITE_KEYWORDS],
  authors: [{ name: SITE_NAME, url: siteConfig.links.github }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: DEFAULT_ROBOTS,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: 'summary',
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
  },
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: siteJsonLd }}
        />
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
