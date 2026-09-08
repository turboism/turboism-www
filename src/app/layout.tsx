import type { Metadata } from 'next';
import { Geist, Geist_Mono, Noto_Serif_SC, Noto_Serif_JP, Tinos } from 'next/font/google';
import './globals.css';
import '@/brand/brand.css';
import './violet-home.css';
import './violet-typography.css';
import { siteConfig } from '@/data/site';

const geistSans = Geist({ variable: '--font-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-mono', subsets: ['latin'] });
// Match the V4 reference's rendered Tinos and Noto Serif CJK faces.
// next/font downloads at build time and serves the fonts from this site.
const displayLatin = Tinos({
  variable: '--font-violet-latin',
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  display: 'swap',
});
// Do not preload complete CJK families. Unicode subsets load as needed.
const displayChinese = Noto_Serif_SC({
  variable: '--font-violet-zh',
  weight: '400',
  preload: false,
  display: 'swap',
});
const displayJapanese = Noto_Serif_JP({
  variable: '--font-violet-ja',
  weight: '400',
  preload: false,
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://turboism.dev'),
  title: siteConfig.name,
  description: siteConfig.description,
  alternates: { canonical: '/' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${displayLatin.variable} ${displayChinese.variable} ${displayJapanese.variable} h-full antialiased`}>
      <body className="relative flex min-h-full flex-col">{children}</body>
    </html>
  );
}
