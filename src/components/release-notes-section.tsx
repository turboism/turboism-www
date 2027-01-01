"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type ReactNode } from "react";
import type { Language } from "@/lib/i18n";
import type { ReleaseNotesMeta } from "@/lib/releases/release-details.mjs";
import styles from "./download-page.module.css";

const MOBILE_SINGLE_COLUMN_QUERY = "(max-width: 860px)";

function getPrefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export interface ReleaseNotesSectionProps {
  lang: Language;
  notesHeading: string;
  fullChangesLabel: string;
  notesFallbackNotice: string;
  notesFallback: string;
  expandNotesLabel: string;
  collapseNotesLabel: string;
  notesCompareUrl: string | null;
  releaseNotes: ReactNode;
  releaseNotesMeta: ReleaseNotesMeta | null;
}

export function ReleaseNotesSection({
  lang,
  notesHeading,
  fullChangesLabel,
  notesFallbackNotice,
  notesFallback,
  expandNotesLabel,
  collapseNotesLabel,
  notesCompareUrl,
  releaseNotes,
  releaseNotesMeta,
}: ReleaseNotesSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTooLong, setIsTooLong] = useState(false);
  const notesRef = useRef<HTMLElement>(null);
  const notesContentRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const toggleContainerRef = useRef<HTMLDivElement>(null);
  const pendingFocusedElementRef = useRef<HTMLElement | null>(null);
  const notesBodyId = useId();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql =
      typeof window.matchMedia === "function"
        ? window.matchMedia(MOBILE_SINGLE_COLUMN_QUERY)
        : null;

    let observer: IntersectionObserver | null = null;

    const disconnectObserver = () => {
      observer?.disconnect();
      observer = null;
    };

    const attachObserverIfNeeded = () => {
      disconnectObserver();
      if (mql?.matches || isExpanded) {
        return;
      }
      const root = notesRef.current;
      const sentinel = sentinelRef.current;
      if (!root || !sentinel || typeof IntersectionObserver === "undefined") {
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry || !entry.rootBounds || entry.rootBounds.height <= 0) {
            return;
          }
          const overflowing =
            !entry.isIntersecting && entry.boundingClientRect.bottom > entry.rootBounds.bottom;
          setIsTooLong(overflowing);
        },
        {
          root,
          rootMargin: "0px 0px -24px 0px",
          threshold: 1,
        },
      );
      observer.observe(sentinel);
    };

    attachObserverIfNeeded();

    const handleMediaChange = (event: MediaQueryListEvent) => {
      pendingFocusedElementRef.current = null;
      if (notesRef.current) {
        notesRef.current.scrollTop = 0;
      }
      if (event.matches) {
        disconnectObserver();
        setIsTooLong(false);
        setIsExpanded(false);
        return;
      }
      attachObserverIfNeeded();
    };

    mql?.addEventListener("change", handleMediaChange);
    return () => {
      disconnectObserver();
      mql?.removeEventListener("change", handleMediaChange);
    };
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded) return;
    const target = pendingFocusedElementRef.current;
    if (!target) return;
    pendingFocusedElementRef.current = null;
    if (notesRef.current) {
      notesRef.current.scrollTop = 0;
    }
    if (typeof document !== "undefined" && document.activeElement === target) {
      const prefersReducedMotion = getPrefersReducedMotion();
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [isExpanded]);

  const handleNotesBodyFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    if (!isTooLong || isExpanded) return;
    const notes = notesRef.current;
    const target = event.target;
    if (!notes || !(target instanceof HTMLElement)) return;

    const notesRect = notes.getBoundingClientRect();
    let shouldExpand = notesRect.height <= 0;

    if (!shouldExpand) {
      const targetRect = target.getBoundingClientRect();
      const toggleRect = toggleContainerRef.current?.getBoundingClientRect();
      const visibleBottom =
        toggleRect && toggleRect.height > 0
          ? Math.min(notesRect.bottom, toggleRect.top)
          : notesRect.bottom;
      shouldExpand =
        notes.scrollTop > 0 || targetRect.top < notesRect.top || targetRect.bottom > visibleBottom;
    }

    if (!shouldExpand) return;

    notes.scrollTop = 0;
    pendingFocusedElementRef.current = target;
    setIsExpanded(true);
  };

  return (
    <section
      ref={notesRef}
      className={styles.notes}
      data-release-notes
      data-notes-collapsed={isTooLong && !isExpanded ? "true" : "false"}
      data-notes-expanded={isExpanded ? "true" : "false"}
    >
      <div className={styles.notesHeader}>
        <h2>{notesHeading}</h2>
        {notesCompareUrl && (
          <div className={styles.notesLinks}>
            <a data-notes-compare href={notesCompareUrl} target="_blank" rel="noopener noreferrer">
              {fullChangesLabel} ↗
            </a>
          </div>
        )}
      </div>
      <div
        id={notesBodyId}
        ref={notesContentRef}
        className={styles.notesBody}
        onFocusCapture={handleNotesBodyFocusCapture}
      >
        {releaseNotesMeta?.fallback && lang !== "en" && (
          <p data-notes-fallback>{notesFallbackNotice}</p>
        )}
        {releaseNotesMeta?.hasNotes && releaseNotes ? releaseNotes : <p>{notesFallback}</p>}
        <span ref={sentinelRef} className={styles.notesSentinel} aria-hidden="true" />
      </div>

      {isTooLong && (
        <div
          ref={toggleContainerRef}
          className={isExpanded ? styles.notesCollapseRow : styles.notesFade}
        >
          <button
            type="button"
            className={styles.notesToggleButton}
            onClick={() => {
              pendingFocusedElementRef.current = null;
              if (notesRef.current) {
                notesRef.current.scrollTop = 0;
              }
              if (isExpanded) {
                setIsExpanded(false);
                const prefersReducedMotion = getPrefersReducedMotion();
                notesRef.current?.scrollIntoView({
                  behavior: prefersReducedMotion ? "auto" : "smooth",
                  block: "nearest",
                });
              } else {
                setIsExpanded(true);
              }
            }}
            aria-expanded={isExpanded}
            aria-controls={notesBodyId}
          >
            <span>{isExpanded ? collapseNotesLabel : expandNotesLabel}</span>
            <span aria-hidden="true" className={styles.toggleArrow}>
              {isExpanded ? "↑" : "↓"}
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
