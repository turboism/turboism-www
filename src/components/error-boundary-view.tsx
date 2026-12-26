"use client";

import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { toHtmlLang } from "@/lib/i18n";
import { errorCopy } from "./error-copy";
import styles from "./error-boundary-view.module.css";

export interface ErrorBoundaryViewProps {
  mode: "not-found" | "error";
  onReset?: () => void;
  digest?: string;
}

export function ErrorBoundaryView({ mode, onReset, digest }: ErrorBoundaryViewProps) {
  const { lang, setLang } = useLocale();
  const copy = errorCopy[lang];
  const scenario = mode === "not-found" ? copy.notFound : copy.runtime;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--tb-paper)]">
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={styles.main} lang={toHtmlLang(lang)}>
        <section className={styles.card} data-error-boundary={mode}>
          <div className={styles.eyebrowRow}>
            <span className={styles.codeBadge}>{scenario.code}</span>
            <p className={styles.eyebrow}>{scenario.eyebrow}</p>
          </div>
          <h1 className={styles.title}>{scenario.title}</h1>
          <p className={styles.description}>{scenario.description}</p>
          {mode === "error" && digest && (
            <p className={styles.reference}>
              {copy.referenceLabel}: {digest}
            </p>
          )}
          <div className={styles.actions}>
            {mode === "error" && onReset ? (
              <>
                <button type="button" className={styles.primaryAction} onClick={onReset}>
                  {copy.actions.retry} ↻
                </button>
                <Link href="/" className={styles.secondaryAction}>
                  {copy.actions.home}
                </Link>
                <Link href="/download" className={styles.tertiaryLink}>
                  {copy.actions.download} →
                </Link>
              </>
            ) : (
              <>
                <Link href="/" className={styles.primaryAction}>
                  {copy.actions.home}
                </Link>
                <Link href="/download" className={styles.secondaryAction}>
                  {copy.actions.download} →
                </Link>
              </>
            )}
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
