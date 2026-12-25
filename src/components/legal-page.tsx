"use client";

import Link from "next/link";
import { Fragment } from "react";
import { useLocale } from "@/components/locale-provider";
import { toHtmlLang } from "@/lib/i18n";
import { legalCopy, type LegalDocument, type LegalSegment } from "./legal-copy";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import styles from "./about-page.module.css";

type LegalKind = "privacy" | "terms";

export function LegalPage({ kind }: { kind: LegalKind }) {
  const { lang, setLang } = useLocale();
  const text = legalCopy[lang];
  const doc = text[kind];

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={styles.main} lang={toHtmlLang(lang)}>
        <LegalArticle doc={doc} titleId={`${kind}-title`} />
        <div className={styles.actions}>
          <Link href="/">{text.actions.home}</Link>
          <a href="https://turboism.dev/plugins">{text.actions.plugins}</a>
          <Link href={kind === "privacy" ? "/terms" : "/privacy"}>
            {kind === "privacy" ? text.actions.terms : text.actions.privacy}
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
        <p className={styles.lead}>
          {doc.lead}
          <br />
          {doc.updated}
        </p>
      </section>
      {doc.sections.map((section) => (
        <section className={styles.section} key={section.heading}>
          <h2>{section.heading}</h2>
          {section.blocks.map((block, index) =>
            block.kind === "p" ? (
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
    if (typeof segment === "string") return <Fragment key={index}>{segment}</Fragment>;
    if (segment.type === "strong") return <strong key={index}>{segment.text}</strong>;
    if (segment.type === "code") return <code key={index}>{segment.text}</code>;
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
