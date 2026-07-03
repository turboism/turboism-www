# Prototype Notes

## Question

What should the project structure and initial scaffolding for Turboism Site look like?

## Decision

Use the stack and structure from `docs/prototype.md`:

- Next.js 16 + App Router + `src/` directory
- Tailwind CSS v4 + shadcn/ui
- Fumadocs for `/docs`
- Static data files for releases, roadmap, plugins, and changelog
- Server-first components with client components only where needed

## Routes Implemented

- `/` landing page (Hero, Features, Architecture, Download, Roadmap)
- `/docs` Fumadocs-powered documentation
- `/download` download and compatibility page
- `/changelog` release notes
- `/roadmap` roadmap
- `/market` plugin marketplace placeholder

## Next Steps

- Validate the directory structure and data flow.
- Choose a visual direction (colors, typography, illustration style).
- Replace placeholder text and data with real content.
- Add OpenGraph images, screenshots, and a real favicon.
- When the structure is approved, either delete this note and continue, or re-scaffold cleanly.

## Status

- Main project restored with all pages; build succeeds and typecheck passes.
- Separate `placeholder/` directory created for a temporary single-page deployment to `www.turboism.dev`.
- Vercel CLI installed globally (`vercel --version` returns 54.18.7).
- Deployment to Vercel requires authentication; see steps below.

## Placeholder

The `placeholder/` directory contains a minimal static HTML page for `www.turboism.dev`. It is intentionally separate from the main prototype so the full site can continue to evolve.

### Deploy with Vercel CLI

```bash
cd /workspace/projects/turboism.dev/placeholder
vercel login          # or use VERCEL_TOKEN env
vercel --prod
```

Then add `www.turboism.dev` in the Vercel dashboard under Project Settings → Domains.

### DNS (Cloudflare)

```
CNAME  www  cname.vercel-dns.com
```

## Notes

- Removed `@import "shadcn/tailwind.css"` from `globals.css` because the package could not be resolved by Turbopack in this shadcn/ui version; Tailwind + tw-animate imports are sufficient for the prototype.
- shadcn/ui components here use Base UI primitives (`render` prop for polymorphism) rather than Radix Slot (`asChild`), so all interactive wrappers were updated accordingly.
- Fumadocs v15 generates `.source/server.ts`; the import in `src/lib/source.ts` uses the `~/*` path alias to reach it.

## How to Run

```bash
npm install
npm run dev
```

Or build:

```bash
npm run build
```
