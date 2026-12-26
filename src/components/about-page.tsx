"use client";
import Link from "next/link";
import { m } from "motion/react";
import { useLocale } from "@/components/locale-provider";
import { BorderBeam } from "@/components/motion/border-beam";
import { useMotionFeaturesReady } from "@/components/motion/features-ready";
import { Reveal } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { DURATION_BASE_SEC, REVEAL_OFFSET_PX, VIOLET_EASE } from "@/components/motion/tokens";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { docsPath } from "@/data/home-copy";
import { toHtmlLang, type Language } from "@/lib/i18n";
import type { AboutCopy } from "./about-copy";
import styles from "./about-page.module.css";

const ABOUT_TITLE_DELAY_SEC = 0.06;
const ABOUT_LEAD_DELAY_SEC = 0.18;

export function AboutPage({ lang, copy }: { lang: Language; copy: AboutCopy }) {
  const { setLang } = useLocale();
  const text = copy;
  const featuresReady = useMotionFeaturesReady();
  const markSegments = [<em key="mark">{text.mark}</em>, text.end].filter(
    (segment) => segment !== "",
  );

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={styles.main} lang={toHtmlLang(lang)}>
        <section className={styles.hero} aria-labelledby="about-title">
          <m.p
            key={featuresReady ? "eyebrow" : "eyebrow-pending"}
            className={styles.eyebrow}
            initial={featuresReady ? { y: REVEAL_OFFSET_PX * 0.5 } : false}
            animate={{ y: 0 }}
            transition={{ duration: DURATION_BASE_SEC, ease: VIOLET_EASE }}
          >
            {text.eyebrow}
          </m.p>
          <h1 id="about-title">
            <TextReveal
              segments={[text.first]}
              baseDelaySec={ABOUT_TITLE_DELAY_SEC}
              className={styles.titleLine}
            />
            <TextReveal segments={markSegments} baseDelaySec={ABOUT_TITLE_DELAY_SEC + 0.07} />
          </h1>
          <m.p
            key={featuresReady ? "lead" : "lead-pending"}
            className={styles.lead}
            initial={featuresReady ? { y: REVEAL_OFFSET_PX * 0.6 } : false}
            animate={{ y: 0 }}
            transition={{
              duration: DURATION_BASE_SEC,
              delay: ABOUT_LEAD_DELAY_SEC,
              ease: VIOLET_EASE,
            }}
          >
            {text.lead}
          </m.p>
        </section>
        <Reveal index={0}>
          <section className={styles.section}>
            <h2>{text.whatTitle}</h2>
            <p>{text.what}</p>
          </section>
        </Reveal>
        <Reveal index={1}>
          <section className={styles.section}>
            <h2>{text.doTitle}</h2>
            <p>{text.doBody}</p>
            <ul className={styles.list}>
              {text.parts.map(([name, href, desc]) => {
                const resolvedHref = href === "/docs" ? docsPath(lang) : href;
                return (
                  <li key={href}>
                    <a href={resolvedHref}>{name}</a> — {desc}
                  </li>
                );
              })}
            </ul>
          </section>
        </Reveal>
        <Reveal index={2}>
          <section className={styles.section}>
            <h2>{text.wantTitle}</h2>
            <p>{text.want}</p>
            <ul className={styles.list}>
              {text.wantLinks.map(([name, href]) => {
                const resolvedHref = href.startsWith("http") ? href : docsPath(lang, href);
                return (
                  <li key={href}>
                    <a href={resolvedHref}>{name}</a>
                  </li>
                );
              })}
            </ul>
          </section>
        </Reveal>
        {text.faq.map(([q, a], index) => (
          <Reveal key={q} index={index + 3}>
            <section className={styles.section}>
              <h2>{q}</h2>
              <p>{a}</p>
              {index === 0 ? (
                <ul className={styles.list}>
                  <li>
                    <Link href="/sponsor">{text.sponsorLabel}</Link>
                  </li>
                  <li>
                    <a
                      href="https://www.raintrap341.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {text.blogLabel}
                    </a>
                  </li>
                </ul>
              ) : null}
            </section>
          </Reveal>
        ))}
        <div className={styles.actions}>
          <Link className={styles.primary} href="/download">
            <BorderBeam variant="primary" />
            {text.download}
            <span aria-hidden="true">↓</span>
          </Link>
          <a href={docsPath(lang)}>
            {text.docs}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
