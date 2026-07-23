# Turboism Site Context

The website for Turboism, a Java Agent & Plugin Framework for Live2D Cubism Editor. This context captures the language used for the site structure, design, and iteration decisions.

## Language

**Iteration Scope**:
The product site retains its visual-polish focus while Turboism documentation and plugin-directory content move to their own authoritative subdomains. `www.turboism.dev` remains a product introduction site rather than the owner of those content areas.
_Avoid_: Retaining a parallel docs or market site on `www`, all-in-one site, full rebuild

**Visual Direction**:
The site's aesthetic identity: cyber/tech, dark-first, with neon accents and runtime/agent motifs. Conveys a serious, capable developer tool.
_Avoid_: Cute, playful, pastel, corporate neutral, character-focused

**Dark Mode Strategy**:
The site is dark-only. There is no light mode or manual toggle. The palette is designed around a deep dark background with high-contrast neon accents.
_Avoid_: Light mode, system-aware toggle, theme switch

**Accent Color**:
The site's primary accent color: Klein blue. Used for CTAs, links, glow effects, code highlights, and key visual elements against the dark background.
_Avoid_: Green, purple, orange, pink as primary accent; pure cyan as the primary accent

**Typography**:
The site's type system: Geist Sans for body/paragraphs and Geist Mono for headings, buttons, labels, and code. Creates a 'system/tooling' voice while keeping readability.
_Avoid_: Decorative display fonts for body, all-monospace layouts, non-Geist fonts without explicit approval

**Background Treatment**:
The ambient visual texture: a dark background with a faint grid, soft radial glows, and subtle gradient accents. Establishes the cyber/tech mood without hurting readability or performance.
_Avoid_: Heavy particle animations, scanline overlays, light-mode backgrounds, flat color without texture

**Card Style**:
The surface style for cards, panels, and containers: glassmorphism with translucent dark backgrounds, backdrop blur, thin neon borders, and subtle glow on hover. Defines the cyber/tech component language.
_Avoid_: Solid flat cards, brutalist shadows, light backgrounds, heavy gradients inside cards

**Module Priority**:
The order of visual redesign: global shell and shared components (header, footer, buttons, cards, background, links) first, then landing page sections, then sub-pages. Ensures consistency before page-specific work.
_Avoid_: Redesigning page sections before shared components, touching every module at once without a system

**Module Iteration Scope**:
The work done on each module: restyle the module's visual treatment and replace placeholder copy/data with real product content. Does not include restructuring pages or adding new sections unless explicitly planned.
_Avoid_: Restyle-only, full redesign, adding new modules, page restructuring

**Button Style**:
The button language: dark buttons with thin Klein blue borders and a soft glow on hover. Primary CTA is filled Klein blue; secondary is outlined. Consistent with the neon/glassmorphism system.
_Avoid_: Pill shapes, terminal rectangles, minimal text buttons as CTAs

**Animation Style**:
The interaction language: subtle hover glows, color transitions, and focus rings. No scroll-triggered reveals or looping effects. Keeps the site performant and accessible.
_Avoid_: Scroll-triggered reveals, looping animations, heavy particle motion, page transitions

**Landing Section Priority**:
The order of landing-page redesign: Hero first, then Features, then Architecture, then Download/Roadmap. The Hero sets the visual and messaging tone for the rest of the page.
_Avoid_: Starting with lower sections, redesigning Features before Hero

**Hero Message**:
The primary value proposition shown in the Hero section: 'Extend and automate Live2D Cubism Editor with Java plugins.' Leads with visitor benefit rather than implementation detail.
_Avoid_: Technical jargon as the headline, feature-list headlines, no clear value proposition

**Hero Visual**:
The main visual element in the Hero section: a realistic code snippet preview showing a Turboism plugin or agent setup. Reinforces the developer-tool positioning and gives visitors a concrete preview.
_Avoid_: Abstract shapes without product context, heavy animations, screenshots that may date quickly

**Hero CTA Structure**:
The Hero call-to-action buttons: Download Preview as primary, View Docs as secondary, and GitHub as a subtle tertiary link. Direct action for visitors ready to try it, documentation for learners.
_Avoid_: No GitHub link, single CTA, vague labels like 'Learn More'

**Site Header**:
The global navigation header: fixed at the top, translucent blurred background, thin neon border/bottom glow, and a floating pill-like shape. Consistent with the glassmorphism/neon system.
_Avoid_: Static minimal header, header that hides on scroll, hero-integrated header without a visible bar

**Site Footer**:
The global footer: a compact footer with the logo, essential links (Docs, Download, GitHub, Roadmap), and copyright. Keeps the page focused and matches a devtool aesthetic.
_Avoid_: Multi-column sitemap, newsletter forms, large branded footer

**Features Content**:
The content of the Features section: keep the existing six features (Java Agent Injection, Mapping-based Reflection, Host API, Plugin Framework, Automation & Replay, Runtime Optimization). Only restyle the presentation, not the copy.
_Avoid_: Reframing as benefits, adding new features, removing existing features

**Features Layout**:
The presentation of the Features section: a uniform 3x2 grid of glassmorphism cards. Each card contains a feature title and description.
_Avoid_: Bento grids, list layouts, split code/feature layouts


