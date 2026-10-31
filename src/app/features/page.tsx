import type { Metadata } from 'next';
import { FeaturesPage } from '@/components/features-page';
export const metadata: Metadata = {title: 'Features · Turboism', description: 'Short demos of what Turboism can do', alternates: {canonical: '/features'}};
export default function Page(){return <FeaturesPage/>;}
