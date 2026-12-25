# Turboism Site Context

## Deployment and content ownership

The product application is the gateway, not the owner of documentation, generated SDK reference, plugin directory or learning content. Keep independently deployed services mounted at the canonical `/docs`, `/sdk`, `/plugins`, and `/learn` routes. Chat and acknowledgements retain their independent services. Do not replace rewrites, verified downloads, release metadata, signatures, checksums, statistics or database/authentication contracts as part of visual changes.

## Approved visual direction — Violet V4 (2026-09-08)

This supersedes the previous blue/sacred/glassmorphism brief. Use #6A5ACD primary, #EEE8AA highlight, #FCFBF7 paper, #30294B text, #756D89 secondary text and #E5E1EE borders. Light mode only; quiet typography and whitespace. No flowers, OC, WebGL sculpture, glowing stars or gradients on the wordmark. Display serif typography belongs to landing/thanks titles; content and controls use the shared sans family, code remains monospace. Preserve semantic warning/error/success colors.

## Shared implementation

`src/brand/brand.css` and `src/brand/shell.tsx` are the canonical versioned source. Sibling repositories vendor the same files at build time; never import a sibling directory or load a runtime stylesheet from the main website. Run the explicit sync script and conformance tests when changing the shared brand. Content sites preserve their own information layout and interaction models.

## Homepage

Use the Violet V4 **single-screen panel**: display serif headline (`Just create` / `专注创作`, without terminal punctuation) with complete `en`/`zh`/`ja`/`ko` copy, primary CTA linking to `/download` (never bypassing its verified availability logic), secondary CTAs to `/features` and locale-preserving `/docs/{lang}`, and on the right a tabbed Turboism panel (MCP & ACP, Performance, Features, SDK) that fills one viewport band on desktop and steps aside below 1024px so the welcome stays centered. The MCP & ACP tab mirrors the plugin window (mist sidebar, paper transcript, sessions, menus, Agent settings, composer) and never sends or fetches; the Performance tab charts five benchmarks measured on a real 814 MB Cubism project as paired before/after bars on a share-of-baseline axis; the Features tab lists every shipping capability; the SDK tab pairs capability rows with a syntax-highlighted Java/Python sample and a keyboard-focusable code region. Tabs rotate every six seconds with a countdown underline, hold on hover, focus, a hidden page or a scrolled-away panel, stop on a manual pick, expose a localized round play/pause control, and stay still under `prefers-reduced-motion` until pressed. The homepage keeps its height contract from the fluid marketing shell: it never locks `html`/`body` scroll, never pins the footer with absolute positioning, and never hides the compatibility line. Hero headline, description, and primary CTA must render immediately visible on SSR (`opacity: 1`), meet WCAG 2.2 AA contrast and focus/skip-link standards, and respect `prefers-reduced-motion`. Do not add the removed open-source/tagline/disclaimer/preview footer copy.

## Navigation and footer

Use the shared text wordmark, canonical navigation, active state, existing locale persistence and icon-only Discord/GitHub links. Preserve site-specific actions and mobile access. The footer keeps the quiet copyright line and adds localized Privacy Policy and Terms of Service entries; legal/license documents and factual installation guidance are not removed.
