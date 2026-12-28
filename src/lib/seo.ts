import type { Metadata, MetadataRoute } from "next";
import { siteConfig } from "@/data/site";

export const SITE_URL = `https://${siteConfig.domain}`;
export const SITE_NAME = siteConfig.name;
export const DEFAULT_DESCRIPTION = siteConfig.description;
export const TITLE_TEMPLATE = "%s · Turboism";
export const CHANGELOG_RSS_PATH = "/changelog/rss.xml";
export const CHANGELOG_RSS_ALTERNATES: NonNullable<NonNullable<Metadata["alternates"]>["types"]> = {
  "application/rss+xml": [
    {
      url: CHANGELOG_RSS_PATH,
      title: `${SITE_NAME} Changelog`,
    },
  ],
};

export const SITE_KEYWORDS = [
  "Turboism",
  "Live2D Cubism",
  "Cubism Editor",
  "Live2D plugin",
  "Java Agent",
  "plugin framework",
  "VTuber rigging",
] as const;

export const GATEWAY_SITEMAPS = [
  `${SITE_URL}/sitemap.xml`,
  `${SITE_URL}/docs/sitemap.xml`,
  `${SITE_URL}/plugins/sitemap.xml`,
  `${SITE_URL}/thanks/sitemap.xml`,
] as const;

export const ROBOTS_DISALLOW_PATHS = ["/api/", "/plugins/dashboard", "/plugins/api/"] as const;

export interface SitemapRouteDefinition {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
}

export const PUBLIC_ROUTES: readonly SitemapRouteDefinition[] = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/download", changeFrequency: "daily", priority: 0.9 },
  { path: "/features", changeFrequency: "weekly", priority: 0.9 },
  { path: "/changelog", changeFrequency: "daily", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/sponsor", changeFrequency: "monthly", priority: 0.6 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

export const DEFAULT_ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  alternatesTypes?: NonNullable<NonNullable<Metadata["alternates"]>["types"]>;
}

/** Builds consistent page-level SEO, Open Graph, and Twitter metadata. */
export function buildPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  alternatesTypes,
}: PageMetadataInput): Metadata {
  const displayTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  const canonicalUrl = path === "/" ? SITE_URL : `${SITE_URL}${path}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
      ...(alternatesTypes ? { types: alternatesTypes } : {}),
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: displayTitle,
      description,
      url: canonicalUrl,
    },
    twitter: {
      card: "summary",
      title: displayTitle,
      description,
    },
  };
}

/** Builds Organization, WebSite, and SoftwareApplication JSON-LD for search engines. */
export function buildSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        sameAs: [siteConfig.links.github],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: ["en", "zh-CN", "ja", "ko"],
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Windows",
        url: SITE_URL,
        downloadUrl: `${SITE_URL}/download`,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}
