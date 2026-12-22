import type { Metadata } from 'next';
import { SponsorPage } from '@/components/sponsor-page';
export const metadata: Metadata = {title: 'Sponsor', description: 'Support the development of Turboism', alternates: {canonical: '/sponsor'}};
export default function Page(){return <SponsorPage/>;}
