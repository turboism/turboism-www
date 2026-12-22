import type { Metadata } from 'next';
import { brandFontVariables } from '@/brand/fonts';
import './globals.css';
import '@/brand/brand.css';
import '@/brand/typography.css';
import './violet-home.css';
import './violet-typography.css';
import { AnnouncementBanner } from '@/components/announcement-banner';
import { siteConfig } from '@/data/site';

export const metadata: Metadata = {
  metadataBase: new URL('https://turboism.dev'),
  title: {
    default: siteConfig.name,
    template: '%s · Turboism',
  },
  description: siteConfig.description,
  alternates: { canonical: '/' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${brandFontVariables} h-full antialiased`}>
      <body className="relative flex min-h-full flex-col"><AnnouncementBanner />{children}</body>
    </html>
  );
}
