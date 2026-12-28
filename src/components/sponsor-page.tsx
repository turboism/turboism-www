"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { ArrowUpRight, Check, Mail, ShieldCheck, Star } from 'lucide-react';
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
  formatSupporterTicketNumber,
  parseContributors,
  pickRandomContributors,
  type Contributor,
} from '@/lib/contributors';
import type { Language } from '@/lib/i18n';
import { applyTiltVariables, resetTiltVariables } from '@/lib/tilt-3d';
import type { SponsorCopy, SponsorPlatformId } from './sponsor-copy';
import { SponsorTicketStub } from './sponsor-ticket-stub';
import styles from './sponsor-page.module.css';

const EXTERNAL_LINK_TARGET = '_blank';
const EXTERNAL_LINK_REL = 'noopener noreferrer';
const THANKS_PAGE_HREF = '/thanks';
const STUDIO_CONTACT_HREF = 'mailto:contact@turboism.dev';
const MAX_VISIBLE_SUPPORTERS = 10;
const SPONSOR_MORE_DELAY_SEC = 0.24;
const SPONSOR_CARD_BASE_DELAY_SEC = 0.12;
const SPONSOR_CARD_STEP_SEC = 0.08;
const SPONSOR_CARD_SHIFT_PX = 18;
const DEFAULT_POINTER_NORM = 0.5;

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

interface SponsorTicketCardProps {
  readonly platform: PlatformMeta;
  readonly labelName: string;
  readonly labelHint: string;
  readonly descriptionId: string;
  readonly ticketNumber: string;
}

/**
 * Renders one interactive holographic sponsorship ticket with a Canvas curved-peel stub.
 */
function SponsorTicketCard({
  platform,
  labelName,
  labelHint,
  descriptionId,
  ticketNumber,
}: SponsorTicketCardProps) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const pointerXNormRef = useRef(DEFAULT_POINTER_NORM);
  const requestStubRedrawRef = useRef<(() => void) | null>(null);
  const lastPullRef = useRef({ x: '', y: '', rot: '' });
  const [isHovered, setIsHovered] = useState(false);

  const handlePointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
    const sample = applyTiltVariables(event.currentTarget, event);
    if (sample) {
      pointerXNormRef.current = Math.min(1, Math.max(0, sample.ratioX));
      requestStubRedrawRef.current?.();
    }
  };

  const handlePointerLeave = (event: PointerEvent<HTMLAnchorElement>) => {
    resetTiltVariables(event.currentTarget);
    pointerXNormRef.current = DEFAULT_POINTER_NORM;
    setIsHovered(false);
  };

  const handlePullChange = useCallback((pullX: number, pullY: number, pullRot: number) => {
    const card = cardRef.current;
    if (!card) return;
    const nextX = `${pullX.toFixed(2)}px`;
    const nextY = `${pullY.toFixed(2)}px`;
    const nextRot = `${pullRot.toFixed(2)}deg`;
    const prev = lastPullRef.current;
    if (prev.x === nextX && prev.y === nextY && prev.rot === nextRot) {
      return;
    }
    if (prev.x !== nextX) {
      card.style.setProperty('--main-pull-x', nextX);
      prev.x = nextX;
    }
    if (prev.y !== nextY) {
      card.style.setProperty('--main-pull-y', nextY);
      prev.y = nextY;
    }
    if (prev.rot !== nextRot) {
      card.style.setProperty('--main-pull-rot', nextRot);
      prev.rot = nextRot;
    }
  }, []);

  return (
    <a
      ref={cardRef}
      className={styles.card}
      data-platform={platform.id}
      href={platform.href}
      target={EXTERNAL_LINK_TARGET}
      rel={EXTERNAL_LINK_REL}
      aria-describedby={descriptionId}
      onPointerEnter={() => setIsHovered(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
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
        <span className={styles.ticketDivider} aria-hidden="true" />
        <span className={styles.ticketBody}>
          <span className={styles.cardWatermark} aria-hidden="true">
            {platform.watermark}
          </span>
          <span className={styles.cardText}>
            <span className={styles.cardTitleRow}>
              <span className={styles.cardSlashMark} aria-hidden="true" />
              <span className={styles.cardTitle}>{labelName}</span>
            </span>
            <span className={styles.cardHint}>{labelHint}</span>
          </span>
        </span>
      </span>
      <SponsorTicketStub
        platformId={platform.id}
        index={platform.index}
        ticketNumber={ticketNumber}
        isHovered={isHovered}
        pointerXNormRef={pointerXNormRef}
        requestRedrawRef={requestStubRedrawRef}
        onPullChange={handlePullChange}
      />
    </a>
  );
}

/**
 * Renders the sponsorship page with an editorial above-the-fold ticket stage
 * followed by funding transparency, sponsorship tiers, and FAQ sections.
 */
export function SponsorPage({ lang, copy }: { lang: Language; copy: SponsorCopy }) {
  const { setLang } = useLocale();
  const text = copy;
  const featuresReady = useMotionFeaturesReady();
  const [supporters, setSupporters] = useState<Contributor[]>([]);
  const [totalSupporters, setTotalSupporters] = useState<number | null>(null);
  const markSegments = [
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
        const parsed = parseContributors(payload);
        setTotalSupporters(parsed.length);
        setSupporters(pickRandomContributors(parsed, MAX_VISIBLE_SUPPORTERS));
      } catch {
        /* Supporter list failures must never block sponsorship links. */
      }
    }
    void loadContributors();
    return () => controller.abort();
  }, []);

  const ticketNumber = totalSupporters !== null ? formatSupporterTicketNumber(totalSupporters) : '';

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
              {text.first ? (
                <TextReveal segments={[text.first]} className={styles.titleLine} />
              ) : null}
              <TextReveal segments={markSegments} baseDelaySec={text.first ? 0.06 : 0} />
            </h1>
            <p className={styles.body}>{text.body}</p>
          </section>

          <m.section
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

        <div className={styles.deck} id="sponsor-platforms">
          <ul className={styles.platformList}>
            {SPONSOR_PLATFORMS.map((platform, idx) => {
              const label = text.platforms[platform.id];
              const itemStyle = { '--float-index': idx } as CSSProperties;
              const descriptionId = `sponsor-platform-desc-${platform.id}`;
              return (
                <m.li
                  key={platform.id}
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
                  <SponsorTicketCard
                    platform={platform}
                    labelName={label.name}
                    labelHint={label.hint}
                    descriptionId={descriptionId}
                    ticketNumber={ticketNumber}
                  />
                  <span id={descriptionId} className="sr-only">
                    {getPlatformAriaLabel(platform.id, text)}
                  </span>
                </m.li>
              );
            })}
          </ul>
        </div>

        {supporters.length > 0 && (
          <aside className={styles.supporters} aria-labelledby="sponsor-supporters-title">
            <h2 id="sponsor-supporters-title" className={styles.supportersTitle}>
              {text.supportersTitle}
            </h2>
            <ul className={styles.supportersList}>
              {supporters.map((contributor) => (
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

      <div className={styles.details}>
        <section className={styles.detailSection} aria-labelledby="sponsor-funding-title">
          <div className={styles.sectionHeader}>
            <h2 id="sponsor-funding-title" className={styles.sectionTitle}>
              {text.funding.title}
            </h2>
            <p className={styles.sectionSummary}>{text.funding.summary}</p>
          </div>
          <ol className={styles.fundingGrid}>
            {text.funding.items.map((item) => (
              <li key={item.index} className={styles.fundingCard}>
                <span className={styles.fundingIndex} aria-hidden="true">
                  {item.index}
                </span>
                <h3 className={styles.fundingTitle}>{item.title}</h3>
                <p className={styles.fundingDesc}>{item.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.detailSection} aria-labelledby="sponsor-tiers-title">
          <div className={styles.sectionHeader}>
            <h2 id="sponsor-tiers-title" className={styles.sectionTitle}>
              {text.tiers.title}
            </h2>
            <p className={styles.sectionSummary}>{text.tiers.summary}</p>
          </div>

          <div className={styles.pledge}>
            <ShieldCheck size={17} strokeWidth={1.9} className={styles.pledgeIcon} aria-hidden="true" />
            <p className={styles.pledgeText}>{text.tiers.noPaywall}</p>
          </div>

          <ul className={styles.tierGrid}>
            {text.tiers.items.map((tier) => {
              const isContact = tier.actionKind === 'contact';
              return (
                <li
                  key={tier.id}
                  className={styles.tierCard}
                  data-tier={tier.id}
                >
                  <div className={styles.tierHead}>
                    <span className={styles.tierBadge}>{tier.badge}</span>
                    <h3 className={styles.tierName}>{tier.name}</h3>
                    <p className={styles.tierAudience}>{tier.audience}</p>
                  </div>

                  <p className={styles.tierDesc}>{tier.description}</p>

                  <div className={styles.tierChannel}>
                    <span className={styles.tierChannelLabel}>{tier.channelLabel}</span>
                    <span className={styles.tierChannelValue}>{tier.channelValue}</span>
                  </div>

                  <ul className={styles.tierBenefits}>
                    {tier.benefits.map((benefit) => (
                      <li key={benefit} className={styles.tierBenefitItem}>
                        <Check size={14} strokeWidth={2.2} className={styles.tierCheck} aria-hidden="true" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    className={isContact ? styles.tierCtaPrimary : styles.tierCta}
                    href={isContact ? STUDIO_CONTACT_HREF : '#sponsor-platforms'}
                  >
                    {isContact ? (
                      <Mail size={14} strokeWidth={1.9} aria-hidden="true" />
                    ) : (
                      <ArrowUpRight size={14} strokeWidth={1.9} aria-hidden="true" />
                    )}
                    <span>{tier.ctaLabel}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={styles.detailSection} aria-labelledby="sponsor-faq-title">
          <div className={styles.sectionHeader}>
            <h2 id="sponsor-faq-title" className={styles.sectionTitle}>
              {text.faq.title}
            </h2>
          </div>
          <dl className={styles.faqGrid}>
            {text.faq.items.map((item) => (
              <div key={item.question} className={styles.faqCard}>
                <dt className={styles.faqQuestion}>{item.question}</dt>
                <dd className={styles.faqAnswer}>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </MarketingViewportShell>
  );
}
