# Turboism Site

Product and download site for Turboism, a Java Agent and plugin framework for Live2D Cubism Editor.

Authoritative sibling services:

- Documentation: <https://docs.turboism.dev>
- Plugin directory: <https://plugin.turboism.dev>
- Learning resources: <https://learn.turboism.dev>
- Release delivery: <https://updates.turboism.dev>

## Stack

- Next.js 16 and React 19
- TypeScript and Tailwind CSS
- Fumadocs for the remaining local reference content
- Cloudflare Workers through OpenNext
- R2-backed incremental cache and a Durable Object revalidation queue

## Development

```bash
npm ci
npm run dev
```

Run the release gates before merging:

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run build:cloudflare
```

`npm run preview:cloudflare` builds and runs the app in the local Workers runtime.

## Production deployment

`.github/workflows/deploy-production.yml` is the only production deployment path. It runs only after a push to `main` and serializes deployments. The credential-free `build` job runs `npm ci`, tests, type-checking, lint, and OpenNext, then uploads the reviewed `.open-next` bundle. The `stage` job receives Cloudflare credentials only for the upload-and-verification step, publishes an immutable Worker version with a `workers.dev` preview URL, and verifies `/` and `/download` before any production cutover. The separately protected `production-cutover` environment gates the final promotion and rollback path.

The `production-preview` and `production-cutover` environments must define:

- environment variable `CLOUDFLARE_ACCOUNT_ID`
- environment variable `CLOUDFLARE_WORKERS_SUBDOMAIN` on `production-preview`
- environment secret `CLOUDFLARE_API_TOKEN`

The Cloudflare account must already contain the R2 bucket named `turboism-www-next-cache`. Keep the active Vercel CNAME in place while the build and `workers.dev` verification run. For the first approved cutover only, remove the conflicting CNAME immediately before approving `production-cutover`; Cloudflare creates the Worker Custom Domain record during promotion. If that first promotion fails, the rollback step detaches the Custom Domain and an operator must immediately restore the recorded Vercel CNAME. Later failures roll back to the previous Worker version automatically.

Record and review the existing DNS target and TTL before the first cutover. Do not start the cutover unless the reviewer has Cloudflare DNS access and the old CNAME restoration command ready.

The `/download` route consumes and verifies:

- `https://updates.turboism.dev/turboism/channels/stable/latest.json`
- the immutable release manifest referenced by that pointer
- `https://updates.turboism.dev/api/v1/download-counts`

Until a real stable pointer and immutable release exist, `/download` intentionally renders a fail-closed unavailable state. Do not add hard-coded release metadata or an unverified fallback during release preparation.

## Public verification

The production workflow verifies that:

- `/` returns the product site, links to `/download`, and is not the retired placeholder;
- `/download` never exposes the old preview release;
- if the stable pointer is absent, `/download` displays the fail-closed unavailable state;
- if the stable pointer exists, its immutable manifest digest matches and `/download` renders all eight canonical assets, URLs, and SHA-256 values;
- all eight immutable assets support exact byte ranges, match their declared sizes, and stream to the published SHA-256 digest without buffering whole installers in memory.

The standalone verifier can also be run with explicit origins:

```bash
SITE_ORIGIN=https://www.turboism.dev \
UPDATES_ORIGIN=https://updates.turboism.dev \
node scripts/verify-production.mjs
```

## Routes

- `/` product landing page
- `/download` verified stable release downloads
- `/changelog` release notes
- `/roadmap` roadmap
- `/docs` legacy local reference content; new documentation belongs on `docs.turboism.dev`
- `/market` legacy placeholder; the public plugin directory is `plugin.turboism.dev`

`PROTOTYPE-NOTES.md`, `docs/prototype.md`, and `placeholder/` are retained only as historical design material. They are not deployment instructions and must not be used for `www.turboism.dev`.
