import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Terms of Service · Turboism',
  description: 'Terms governing use of Turboism and third-party plugin submissions on Turboism Plugin Directory.',
  alternates: { canonical: '/terms' },
};

export default function Page() {
  return <LegalPage kind="terms" />;
}
