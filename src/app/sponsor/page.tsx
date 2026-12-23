import type { Metadata } from 'next';
import { SponsorPage } from '@/components/sponsor-page';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Sponsor',
  description: 'Support the development of Turboism.',
  path: '/sponsor',
});

export default function Page() {
  return <SponsorPage />;
}
