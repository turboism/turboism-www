"use client";

import { useSyncExternalStore, type CSSProperties } from 'react';
import { Coffee, Sparkles, Star, Users } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_LANGUAGE, type Language, persistLanguage, readStoredLanguage } from '@/lib/i18n';
import { applyTiltVariables, resetTiltVariables } from '@/lib/tilt-3d';
import styles from './sponsor-page.module.css';

const LANGUAGE_CHANGE_EVENT = 'turboism:language';
const EXTERNAL_LINK_TARGET = '_blank';
const EXTERNAL_LINK_REL = 'noopener noreferrer';

const SPONSOR_URLS = {
  afdian: 'https://ifdian.net/a/raintrap341',
  kofi: 'https://ko-fi.com/raintrap341',
  unifans: 'https://app.unifans.io/c/raintrap341',
  github: 'https://github.com/turboism/Turboism',
} as const;

type PlatformId = 'afdian' | 'kofi' | 'unifans';

const TICKET_BRAND_STAMP = 'TURBOISM';
const TICKET_EDITION_YEAR = '2026';

interface PlatformMeta {
  readonly id: PlatformId;
  readonly index: string;
  readonly serial: string;
  readonly href: string;
  readonly icon: typeof Sparkles;
}

const SPONSOR_PLATFORMS: readonly PlatformMeta[] = [
  { id: 'afdian', index: '01', serial: 'TB-2601', href: SPONSOR_URLS.afdian, icon: Sparkles },
  { id: 'kofi', index: '02', serial: 'TB-2602', href: SPONSOR_URLS.kofi, icon: Coffee },
  { id: 'unifans', index: '03', serial: 'TB-2603', href: SPONSOR_URLS.unifans, icon: Users },
];

const copy = {
  ko: {
    first: '',
    mark: 'Help!',
    end: '',
    body: 'And I do appreciate you being round.',
    button: 'Afdian에서 후원하기',
    kofi: 'Ko-fi에서 후원하기',
    unifans: 'Unifans에서 후원하기',
    githubStar: 'GitHub Star로 지원하기',
    platforms: {
      afdian: { name: 'Afdian', hint: 'WeChat Pay · Alipay' },
      kofi: { name: 'Ko-fi', hint: 'PayPal · 카드 간편 후원' },
      unifans: { name: 'Unifans', hint: '멤버십 · 일회성 후원' },
    },
    other: '다양한 방법으로 함께할 수 있어요',
    contribute: '문제 제보, 아이디어 공유, 코드 기여',
  },
  zh: {
    first: '',
    mark: 'Help!',
    end: '',
    body: 'And I do appreciate you being round.',
    button: '通过爱发电支持',
    kofi: '通过 Ko-fi 支持',
    unifans: '通过引力圈支持',
    githubStar: '通过 GitHub Star 支持',
    platforms: {
      afdian: { name: '爱发电', hint: '微信 · 支付宝' },
      kofi: { name: 'Ko-fi', hint: 'PayPal · 国际银行卡' },
      unifans: { name: '引力圈', hint: '订阅 · 单次赞助' },
    },
    other: '不止一种支持方式',
    contribute: '报告问题、分享想法，或贡献代码',
  },
  en: {
    first: '',
    mark: 'Help!',
    end: '',
    body: 'And I do appreciate you being round.',
    button: 'Support on Afdian',
    kofi: 'Support on Ko-fi',
    unifans: 'Support on Unifans',
    githubStar: 'Support via GitHub Star',
    platforms: {
      afdian: { name: 'Afdian', hint: 'WeChat Pay · Alipay' },
      kofi: { name: 'Ko-fi', hint: 'PayPal · Card · Tips' },
      unifans: { name: 'Unifans', hint: 'Memberships · Tips' },
    },
    other: 'More than one way to help',
    contribute: 'Report a bug, share an idea, or contribute code',
  },
  ja: {
    first: '',
    mark: 'Help!',
    end: '',
    body: 'And I do appreciate you being round.',
    button: '愛発電で支援する',
    kofi: 'Ko-fi で支援する',
    unifans: 'Unifans で支援する',
    githubStar: 'GitHub Star で支援する',
    platforms: {
      afdian: { name: '愛発電', hint: 'WeChat Pay · Alipay' },
      kofi: { name: 'Ko-fi', hint: 'PayPal · クレジットカード' },
      unifans: { name: 'Unifans', hint: 'メンバーシップ · 単発支援' },
    },
    other: '支援のかたちは、ひとつではありません',
    contribute: '不具合の報告、アイデアの共有、コードの貢献',
  },
};

function subscribeLanguage(callback: () => void) {
  window.addEventListener(LANGUAGE_CHANGE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(LANGUAGE_CHANGE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getLanguageSnapshot(): Language {
  return readStoredLanguage() ?? DEFAULT_LANGUAGE;
}

function getServerLanguageSnapshot(): Language {
  return DEFAULT_LANGUAGE;
}

function getPlatformAriaLabel(
  platformId: PlatformId,
  text: (typeof copy)[Language]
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
export function SponsorPage() {
  const lang = useSyncExternalStore(
    subscribeLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );
  const text = copy[lang];

  function handleLanguageChange(next: Language) {
    persistLanguage(next);
    window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
  }

  return (
    <div className={`${styles.site} tb-sponsor-page`}>
      <SiteHeader lang={lang} setLang={handleLanguageChange} />

      <main className={styles.main}>
        <div className={styles.stage}>
          <div className={styles.intro}>
            <section className={styles.hero} aria-labelledby="sponsor-title">
              <h1 id="sponsor-title">
                {text.first}
                <em>{text.mark}</em>
                {text.end}
              </h1>
              <p className={styles.body}>{text.body}</p>
            </section>

            <section className={styles.more} aria-labelledby="other-support">
              <h2 id="other-support">{text.other}</h2>
              <p>{text.contribute}</p>
              <a
                className={styles.starButton}
                href={SPONSOR_URLS.github}
                target={EXTERNAL_LINK_TARGET}
                rel={EXTERNAL_LINK_REL}
              >
                <Star size={15} strokeWidth={1.85} aria-hidden="true" />
                <span>{text.githubStar}</span>
                <span className={styles.inlineArrow} aria-hidden="true">↗</span>
              </a>
            </section>
          </div>

          <div className={styles.deck}>
            <ul className={styles.platformList}>
              {SPONSOR_PLATFORMS.map((platform, idx) => {
                const Icon = platform.icon;
                const label = text.platforms[platform.id];
                const itemStyle = { '--float-index': idx } as CSSProperties;
                return (
                  <li key={platform.id} className={styles.platformItem} style={itemStyle}>
                    <a
                      className={styles.card}
                      data-platform={platform.id}
                      href={platform.href}
                      target={EXTERNAL_LINK_TARGET}
                      rel={EXTERNAL_LINK_REL}
                      aria-label={getPlatformAriaLabel(platform.id, text)}
                      onPointerMove={(event) => applyTiltVariables(event.currentTarget, event)}
                      onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
                    >
                      <span className={styles.cardSurface}>
                        <span className={styles.cardPaperGrain} aria-hidden="true" />
                        <span className={styles.cardArtFog} aria-hidden="true" />
                        <span className={styles.cardArt} aria-hidden="true" />
                        <span className={styles.cardFogVeil} aria-hidden="true" />
                        <span className={styles.cardHolo} aria-hidden="true" />
                        <span className={styles.cardSparkle} aria-hidden="true" />
                        <span className={styles.cardSheen} aria-hidden="true" />
                        <span className={styles.cardInnerFrame} aria-hidden="true" />
                        <span className={styles.ticketStub} aria-hidden="true">
                          <span className={styles.stubStamp}>{TICKET_BRAND_STAMP}</span>
                          <span className={styles.cardIndex}>{platform.index}</span>
                          <span className={styles.stubBarcode} />
                          <span className={styles.stubSerial}>{platform.serial}</span>
                        </span>
                        <span className={styles.ticketDivider} aria-hidden="true" />
                        <span className={styles.ticketBody}>
                          <span className={styles.cardIcon} aria-hidden="true">
                            <Icon size={17} strokeWidth={1.8} />
                          </span>
                          <span className={styles.cardText}>
                            <span className={styles.cardMetaRow} aria-hidden="true">
                              <span className={styles.editionDot} />
                              <span className={styles.editionCode}>
                                {platform.serial} · {TICKET_EDITION_YEAR}
                              </span>
                            </span>
                            <span className={styles.cardTitle}>{label.name}</span>
                            <span className={styles.cardHint}>{label.hint}</span>
                          </span>
                          <span className={styles.cardArrowWrap} aria-hidden="true">
                            <span className={styles.cardArrow}>↗</span>
                          </span>
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
