'use client';

import Link from 'next/link';
import { Fragment, useEffect, useSyncExternalStore } from 'react';
import { DEFAULT_LANGUAGE, persistLanguage, readStoredLanguage, type Language } from '@/lib/i18n';
import { legalCopy, type LegalDocument, type LegalSegment } from './legal-copy';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import styles from './about-page.module.css';

type LegalKind = 'privacy' | 'terms';

function subscribe(callback: () => void) {
  window.addEventListener('turboism:language', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener('turboism:language', callback);
    window.removeEventListener('storage', callback);
  };
}

const snapshot = () => readStoredLanguage() ?? DEFAULT_LANGUAGE;
const serverSnapshot = () => DEFAULT_LANGUAGE;

export function LegalPage({ kind }: { kind: LegalKind }) {
  const lang = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const text = legalCopy[lang];
  const doc = text[kind];

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  }, [lang]);

  function changeLanguage(next: Language) {
    persistLanguage(next);
    window.dispatchEvent(new Event('turboism:language'));
  }

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={changeLanguage} />
      <main className={styles.main} lang={lang === 'zh' ? 'zh-CN' : lang}>
        <LegalArticle doc={doc} titleId={`${kind}-title`} />
        <div className={styles.actions}>
          <Link href="/">{text.actions.home}</Link>
          <a href="https://turboism.dev/plugins">{text.actions.plugins}</a>
          <Link href={kind === 'privacy' ? '/terms' : '/privacy'}>
            {kind === 'privacy' ? text.actions.terms : text.actions.privacy}
          </Link>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}

function LegalArticle({ doc, titleId }: { doc: LegalDocument; titleId: string }) {
  return (
    <>
      <section className={styles.hero} aria-labelledby={titleId}>
        <p className={styles.eyebrow}>{doc.eyebrow}</p>
        <h1 id={titleId}>
          {doc.title.primary}
          <br />
          <em>{doc.title.accent}</em>
        </h1>
        <p className={styles.lead}>{doc.lead}<br />{doc.updated}</p>
      </section>
      {doc.sections.map((section) => (
        <section className={styles.section} key={section.heading}>
          <h2>{section.heading}</h2>
          {section.blocks.map((block, index) =>
            block.kind === 'p' ? (
              <p key={index}>{renderSegments(block.segments)}</p>
            ) : (
              <ul className={styles.list} key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderSegments(item)}</li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}
    </>
  );
}

function renderSegments(segments: LegalSegment[]) {
  return segments.map((segment, index) => {
    if (typeof segment === 'string') return <Fragment key={index}>{segment}</Fragment>;
    if (segment.type === 'strong') return <strong key={index}>{segment.text}</strong>;
    if (segment.type === 'code') return <code key={index}>{segment.text}</code>;
    return segment.external ? (
      <a key={index} href={segment.href} target="_blank" rel="noopener noreferrer">
        {segment.label}
      </a>
    ) : (
      <a key={index} href={segment.href}>
        {segment.label}
      </a>
    );
  });
}
