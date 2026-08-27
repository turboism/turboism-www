# Prototype Notes

Historical record of the initial Turboism site scaffold.

The current product site is the root Next.js application. Production deployment is defined only by `.github/workflows/deploy-production.yml`; the retired `placeholder/` directory and the earlier Vercel commands in repository history are not deployment instructions.

The original prototype established:

- Next.js App Router under `src/`
- Tailwind CSS and shadcn/ui
- Fumadocs-backed local reference routes
- server-first components with client components only where needed
- initial landing, documentation, download, changelog, roadmap, and marketplace routes

Current operational details, quality gates, Cloudflare resources, release-manifest prerequisites, and public verification are documented in `README.md`.

Implementation notes retained from the prototype:

- `globals.css` does not import `shadcn/tailwind.css`; Tailwind and `tw-animate` provide the required styles for this version.
- shadcn/ui components use Base UI primitives and the `render` prop for polymorphism.
- Fumadocs generates `.source/server.ts`; `src/lib/source.ts` reaches it through the `~/*` path alias.
