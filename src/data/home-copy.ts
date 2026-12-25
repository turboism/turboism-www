import type { BrandLocale } from "@/brand/shell";

/** Build a locale-preserving apex-relative path into mounted `/docs`. */
export function docsPath(locale: BrandLocale, subpath = ""): string {
  const clean = subpath.replace(/^\/+/, "");
  return clean ? `/docs/${locale}/${clean}` : `/docs/${locale}`;
}
