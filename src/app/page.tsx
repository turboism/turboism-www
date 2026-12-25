import './violet-home.css';
import './violet-typography.css';
import { Hero } from '@/components/hero';
import { MarketingViewportShell } from '@/components/marketing-viewport-shell';
import { resolveRequestLocale } from '@/lib/request-locale';

export default async function HomePage() {
  const lang = await resolveRequestLocale();
  return (
    <MarketingViewportShell lang={lang} className="tb-homepage">
      <Hero lang={lang} />
    </MarketingViewportShell>
  );
}
