import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Privacy Policy · Turboism',
  description: 'How Turboism and Turboism Plugin Directory handle OAuth sign-in, session cookies, and submitted plugins.',
  alternates: { canonical: '/privacy' },
};

export default function Page() {
  return <LegalPage kind="privacy" />;
}
