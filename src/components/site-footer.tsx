"use client";

import Link from "next/link";
import { BrandFooter } from "@/brand/shell";
import type { Language } from "@/lib/i18n";
import { legalCopy } from "./legal-copy";
import styles from "./site-footer.module.css";

export function SiteFooter({ lang }: { lang: Language }) {
  const { footer } = legalCopy[lang];
  return (
    <BrandFooter>
      <nav aria-label={footer.label} className={styles.legal}>
        <Link href="/privacy">{footer.privacy}</Link>
        <Link href="/terms">{footer.terms}</Link>
      </nav>
    </BrandFooter>
  );
}
