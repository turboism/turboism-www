"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import { Star } from 'lucide-react';
import { m } from 'motion/react';
import { useLocale } from '@/components/locale-provider';
import { MarketingViewportShell } from '@/components/marketing-viewport-shell';
import { BorderBeam } from '@/components/motion/border-beam';
import { useMotionFeaturesReady } from '@/components/motion/features-ready';
import { TextReveal } from '@/components/motion/text-reveal';
import {
  DURATION_BASE_SEC,
  REVEAL_OFFSET_PX,
  VIOLET_EASE,
} from '@/components/motion/tokens';
import {
  CONTRIBUTORS_JSON_URL,
  parseContributors,
  type Contributor,
} from '@/lib/contributors';
import type { Language } from '@/lib/i18n';
import { applyTiltVariables, resetTiltVariables } from '@/lib/tilt-3d';
import type { SponsorCopy, SponsorPlatformId } from './sponsor-copy';
import styles from './sponsor-page.module.css';

const EXTERNAL_LINK_TARGET = '_blank';
const EXTERNAL_LINK_REL = 'noopener noreferrer';
const THANKS_PAGE_HREF = '/thanks';
const MAX_VISIBLE_SUPPORTERS = 10;
const SPONSOR_MORE_DELAY_SEC = 0.24;
const SPONSOR_CARD_BASE_DELAY_SEC = 0.12;
const SPONSOR_CARD_STEP_SEC = 0.08;
const SPONSOR_CARD_SHIFT_PX = 18;

const SPONSOR_URLS = {
  afdian: 'https://ifdian.net/a/raintrap341',
  kofi: 'https://ko-fi.com/raintrap341',
  unifans: 'https://app.unifans.io/c/raintrap341',
  github: 'https://github.com/turboism/Turboism',
} as const;

type PlatformId = SponsorPlatformId;

interface PlatformMeta {
  readonly id: PlatformId;
  readonly index: string;
  readonly watermark: string;
  readonly href: string;
}

const SPONSOR_PLATFORMS: readonly PlatformMeta[] = [
  { id: 'afdian', index: '01', watermark: 'AFDIAN', href: SPONSOR_URLS.afdian },
  { id: 'kofi', index: '02', watermark: 'KO-FI', href: SPONSOR_URLS.kofi },
  { id: 'unifans', index: '03', watermark: 'UNIFANS', href: SPONSOR_URLS.unifans },
];

function getPlatformAriaLabel(
  platformId: PlatformId,
  text: SponsorCopy
): string {
  if (platformId === 'afdian') {
    return text.button;
  }
  if (platformId === 'kofi') {
    return text.kofi;
  }
  return text.unifans;
}

/**
 * Renders the single-viewport sponsorship page with a two-column editorial
 * layout and holographic 3D ticket-stub sponsorship cards.
 */
export function SponsorPage({ lang, copy }: { lang: Language; copy: SponsorCopy }) {
  const { setLang } = useLocale();
  const text = copy;
  const featuresReady = useMotionFeaturesReady();
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const headlineSegments = [
    text.first,
    <em key="mark">{text.mark}</em>,
    text.end,
  ].filter((segment) => segment !== '');

  useEffect(() => {
    const controller = new AbortController();
    async function loadContributors() {
      try {
        const response = await fetch(CONTRIBUTORS_JSON_URL, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return;
        const payload: unknown = await response.json();
        setContributors(parseContributors(payload));
      } catch {
        /* Supporter list failures must never block sponsorship links. */
      }
    }
    void loadContributors();
    return () => controller.abort();
  }, []);

  return (
    <MarketingViewportShell
      lang={lang}
      onLanguageChange={setLang}
      className="tb-sponsor-page"
      mainClassName={styles.main}
    >
      <div className={styles.stage}>
          <div className={styles.intro}>
            <section className={styles.hero} aria-labelledby="sponsor-title">
              <h1 id="sponsor-title">
                <TextReveal segments={headlineSegments} />
              </h1>
              <p className={styles.body}>{text.body}</p>
            </section>

            <m.section
              key={featuresReady ? 'more' : 'more-pending'}
              className={styles.more}
              aria-labelledby="other-support"
              initial={featuresReady ? { y: REVEAL_OFFSET_PX * 0.6 } : false}
              animate={{ y: 0 }}
              transition={{ duration: DURATION_BASE_SEC, delay: SPONSOR_MORE_DELAY_SEC, ease: VIOLET_EASE }}
            >
              <h2 id="other-support">{text.other}</h2>
              <p>{text.contribute}</p>
              <a
                className={styles.starButton}
                href={SPONSOR_URLS.github}
                target={EXTERNAL_LINK_TARGET}
                rel={EXTERNAL_LINK_REL}
              >
                <BorderBeam variant="warm" />
                <Star size={15} strokeWidth={1.85} aria-hidden="true" />
                <span>{text.githubStar}</span>
              </a>
            </m.section>
          </div>

          <div className={styles.deck}>
            <ul className={styles.platformList}>
              {SPONSOR_PLATFORMS.map((platform, idx) => {
                const label = text.platforms[platform.id];
                const itemStyle = { '--float-index': idx } as CSSProperties;
                const descriptionId = `sponsor-platform-desc-${platform.id}`;
                return (
                  <m.li
                    key={featuresReady ? platform.id : `pending-${platform.id}`}
                    className={styles.platformItem}
                    style={itemStyle}
                    initial={featuresReady ? { x: SPONSOR_CARD_SHIFT_PX } : false}
                    animate={{ x: 0 }}
                    transition={{
                      duration: DURATION_BASE_SEC,
                      delay: SPONSOR_CARD_BASE_DELAY_SEC + idx * SPONSOR_CARD_STEP_SEC,
                      ease: VIOLET_EASE,
                    }}
                  >
                    <a
                      className={styles.card}
                      data-platform={platform.id}
                      href={platform.href}
                      target={EXTERNAL_LINK_TARGET}
                      rel={EXTERNAL_LINK_REL}
                      aria-describedby={descriptionId}
                      onPointerMove={(event) => applyTiltVariables(event.currentTarget, event)}
                      onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
                    >
                      <span className={styles.cardSurface}>
                        <span className={styles.cardPaperGrain} aria-hidden="true" />
                        <span className={styles.cardArtFog} aria-hidden="true" />
                        <span className={styles.cardArt} aria-hidden="true" />
                        <span className={styles.cardFogVeil} aria-hidden="true" />
                        <span className={styles.cardDotGrid} aria-hidden="true" />
                        <span className={styles.cardHolo} aria-hidden="true" />
                        <span className={styles.cardSparkle} aria-hidden="true" />
                        <span className={styles.cardSheen} aria-hidden="true" />
                        <span className={styles.cardInnerFrame} aria-hidden="true" />
                        <span className={styles.cardAccentBar} aria-hidden="true" />
                        <span className={styles.ticketStub} aria-hidden="true">
                          <span className={styles.cardIndex}>{platform.index}</span>
                          <span className={styles.stubBarcode} />
                        </span>
                        <span className={styles.ticketDivider} aria-hidden="true" />
                        <span className={styles.ticketBody}>
                          <span className={styles.cardWatermark} aria-hidden="true">
                            {platform.watermark}
                          </span>
                          <span className={styles.cardText}>
                            <span className={styles.cardTitleRow}>
                              <span className={styles.cardSlashMark} aria-hidden="true" />
                              <span className={styles.cardTitle}>{label.name}</span>
                            </span>
                            <span className={styles.cardHint}>{label.hint}</span>
                          </span>
                        </span>
                      </span>
                    </a>
                    <span id={descriptionId} className="sr-only">
                      {getPlatformAriaLabel(platform.id, text)}
                    </span>
                  </m.li>
                );
              })}
            </ul>
          </div>

          {contributors.length > 0 && (
            <aside className={styles.supporters} aria-labelledby="sponsor-supporters-title">
              <h2 id="sponsor-supporters-title" className={styles.supportersTitle}>
                {text.supportersTitle}
              </h2>
              <ul className={styles.supportersList}>
                {contributors.slice(0, MAX_VISIBLE_SUPPORTERS).map((contributor) => (
                  <li key={contributor.name} className={styles.supporterItem}>
                    {contributor.profileUrl ? (
                      <a
                        className={styles.supporterLink}
                        href={contributor.profileUrl}
                        target={EXTERNAL_LINK_TARGET}
                        rel={EXTERNAL_LINK_REL}
                      >
                        {contributor.name}
                      </a>
                    ) : (
                      <span className={styles.supporterName}>{contributor.name}</span>
                    )}
                  </li>
                ))}
              </ul>
              <a className={styles.supportersViewAll} href={THANKS_PAGE_HREF}>
                {text.viewAllSupporters}
              </a>
            </aside>
          )}
      </div>
    </MarketingViewportShell>
  );
}
