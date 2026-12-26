"use client";

import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import { PageShell } from "@/components/page-shell";
import { errorCopy } from "./error-copy";
import styles from "./error-boundary-view.module.css";

export interface ErrorBoundaryViewProps {
  mode: "not-found" | "error";
  onReset?: () => void;
  digest?: string;
}

export function ErrorBoundaryView({ mode, onReset, digest }: ErrorBoundaryViewProps) {
  const { lang } = useLocale();
  const copy = errorCopy[lang];
  const scenario = mode === "not-found" ? copy.notFound : copy.runtime;

  return (
    <PageShell mainClassName={styles.main}>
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
    </PageShell>
  );
}
