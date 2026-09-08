import type { Metadata } from 'next';
import { SponsorPage } from '@/components/sponsor-page';
import './sponsor.css';
export const metadata: Metadata = { title: 'Support Turboism', description: 'Support the development of Turboism', alternates: { canonical: '/sponsor' } };
export default function Page() { return <SponsorPage/>; }
