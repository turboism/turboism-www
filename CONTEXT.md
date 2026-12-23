# Turboism Site Context

## Deployment and content ownership

The product application is the gateway, not the owner of documentation, generated SDK reference, plugin directory or learning content. Keep independently deployed services mounted at the canonical `/docs`, `/sdk`, `/plugins`, and `/learn` routes. Chat and acknowledgements retain their independent services. Do not replace rewrites, verified downloads, release metadata, signatures, checksums, statistics or database/authentication contracts as part of visual changes.

## Approved visual direction — Violet V4 (2026-09-08)

This supersedes the previous blue/sacred/glassmorphism brief. Use #6A5ACD primary, #EEE8AA highlight, #FCFBF7 paper, #30294B text, #756D89 secondary text and #E5E1EE borders. Light mode only; quiet typography and whitespace. No flowers, OC, WebGL sculpture, glowing stars or gradients on the wordmark. Display serif typography belongs to landing/thanks titles; content and controls use the shared sans family, code remains monospace. Preserve semantic warning/error/success colors.

## Shared implementation

`src/brand/brand.css` and `src/brand/shell.tsx` are the canonical versioned source. Sibling repositories vendor the same files at build time; never import a sibling directory or load a runtime stylesheet from the main website. Run the explicit sync script and conformance tests when changing the shared brand. Content sites preserve their own information layout and interaction models.

## Homepage

Use the Violet V4 **Hero + Live Workspace Preview long-page** (Direction B): display serif headline (`Just create` / `专注创作`, without terminal punctuation) with complete `en`/`zh`/`ja`/`ko` copy, primary CTA linking to `/download` (never bypassing its verified availability logic), secondary CTAs to `/features` and locale-preserving `/docs/{lang}`, and an interactive Cubism + Turboism workspace preview above the fold. Below the fold, organize content into hairline-divided (`#E5E1EE`) editorial sections covering core workflow & performance highlights, plugin ecosystem & AI Agent / MCP integration (with locale-preserving links to `/plugins`, `/sdk/index.html`, `/docs/{lang}`, and `/learn?lang={lang}`), and Cubism Editor `5.0.00 – 5.3.05` compatibility with a closing `/download` CTA. Hero headline, description, and primary CTA must render immediately visible on SSR (`opacity: 1`), meet WCAG 2.2 AA contrast and focus/skip-link standards, and respect `prefers-reduced-motion`. Do not add the removed open-source/tagline/disclaimer/preview footer copy.

## Navigation and footer

Use the shared text wordmark, canonical navigation, active state, existing locale persistence and icon-only Discord/GitHub links. Preserve site-specific actions and mobile access. The footer keeps the quiet copyright line and adds localized Privacy Policy and Terms of Service entries; legal/license documents and factual installation guidance are not removed.
