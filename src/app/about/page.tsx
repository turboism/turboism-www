import type { Metadata } from 'next';
import { AboutPage } from '@/components/about-page';
export const metadata: Metadata = {title: 'About · Turboism', description: 'What Turboism is and what it does', alternates: {canonical: '/about'}};
export default function Page(){return <AboutPage/>;}
