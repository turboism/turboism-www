"use client";

import { useEffect, useSyncExternalStore } from "react";
import { brandFontVariables } from "@/brand/fonts";
import "./globals.css";
import "@/brand/brand.css";
import "@/brand/typography.css";
import { errorCopy } from "@/components/error-copy";
import styles from "@/components/error-boundary-view.module.css";
import { DEFAULT_LANGUAGE, readStoredLanguage, toHtmlLang, type Language } from "@/lib/i18n";

function subscribeLanguage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("turboism:language", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("turboism:language", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSafeStoredLanguage(): Language {
  try {
    return readStoredLanguage() ?? DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function getServerLanguage(): Language {
  return DEFAULT_LANGUAGE;
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const lang = useSyncExternalStore(subscribeLanguage, getSafeStoredLanguage, getServerLanguage);
  const copy = errorCopy[lang];
  const scenario = copy.runtime;

  useEffect(() => {
    const details: Record<string, string | undefined> = {
      name: error.name || "Error",
      digest: error.digest,
    };
    if (process.env.NODE_ENV !== "production" && error.message) {
      details.message = error.message;
    }
    console.error("Unhandled global error:", details);
  }, [error]);

  return (
    <html
      lang={toHtmlLang(lang)}
      suppressHydrationWarning
      className={`${brandFontVariables} h-full antialiased`}
    >
      <head>
        <title>{`${scenario.title} · Turboism`}</title>
      </head>
      <body className="relative flex min-h-full flex-col bg-[var(--tb-paper)] text-[var(--tb-ink)]">
        <header className="tb-header">
          <div className="tb-header-row">
            {/* Native <a> is intentional in global-error because RootLayout/router context may be unavailable. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="tb-logo">
              Turboism
            </a>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className={styles.main} lang={toHtmlLang(lang)}>
          <section className={styles.card} data-error-boundary="global-error">
            <div className={styles.eyebrowRow}>
              <span className={styles.codeBadge}>{scenario.code}</span>
              <p className={styles.eyebrow}>{scenario.eyebrow}</p>
            </div>
            <h1 className={styles.title}>{scenario.title}</h1>
            <p className={styles.description}>{scenario.description}</p>
            {error.digest && (
              <p className={styles.reference}>
                {copy.referenceLabel}: {error.digest}
              </p>
            )}
            <div className={styles.actions}>
              <button type="button" className={styles.primaryAction} onClick={reset}>
                {copy.actions.retry} ↻
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className={styles.secondaryAction}>
                {copy.actions.home}
              </a>
              <a href="/download" className={styles.tertiaryLink}>
                {copy.actions.download} →
              </a>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
