# Turboism Site

Product and download site for Turboism, a Java Agent and plugin framework for Live2D Cubism Editor.

Canonical public routes:

- Product: <https://turboism.dev>
- Documentation: <https://turboism.dev/docs>
- SDK API reference: <https://turboism.dev/sdk>
- Plugin directory: <https://turboism.dev/plugins>
- Learning resources: <https://turboism.dev/learn>
- Acknowledgements: <https://turboism.dev/thanks> (served by the independent Thanks deployment)

Independent services remain on subdomains:

- Chat: <https://chat.turboism.dev>
- Release delivery: <https://updates.turboism.dev>

## Stack

- Next.js 16 and React 19
- TypeScript and Tailwind CSS
- Independent docs, plugin, and learning services mounted through path-preserving rewrites
- Cloudflare Workers through OpenNext
- R2-backed incremental cache and a Durable Object revalidation queue

## Development

```bash
npm ci
npm run dev
```

Run the same credential-free checks and Worker build used by production:

```bash
npm run release:check
npm run release:build
```

`npm run preview:cloudflare` builds and runs the app in the local Workers runtime.

## Production deployment

`.github/workflows/deploy-production.yml` is the only production deployment path. A push to `main` runs `release:check`, builds with `release:build`, uploads the reviewed `.open-next` bundle as an immutable Worker preview, runs `verify:deployment`, and then gates promotion through the protected `production-cutover` environment. `verify:production` runs the same verifier against the public origins. Deployments are serialized and failed promotions roll back.

The `production-preview` and `production-cutover` environments must define:

- environment variable `CLOUDFLARE_ACCOUNT_ID`
- environment variable `CLOUDFLARE_WORKERS_SUBDOMAIN` on `production-preview`
- environment secret `CLOUDFLARE_API_TOKEN`

The Cloudflare account must already contain the R2 bucket named `turboism-www-next-cache`. The Worker owns both `turboism.dev` and `www.turboism.dev`; the latter redirects path-preservingly to the apex. Keep any active apex DNS record in place while the build and `workers.dev` verification run. For the first approved apex cutover only, remove a conflicting record immediately before approving `production-cutover`; Cloudflare creates the Worker Custom Domain record during promotion. If that first promotion fails, the rollback step detaches the apex Custom Domain and an operator must immediately restore the recorded DNS target. Later failures roll back to the previous Worker version automatically.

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

Run the verifier against production or an explicit staged origin:

```bash
npm run verify:production

SITE_ORIGIN=https://staged-worker.example.workers.dev \
UPDATES_ORIGIN=https://updates.turboism.dev \
npm run verify:deployment
```

## Routes

- `/` product landing page
- `/download` verified stable release downloads
- `/changelog` release notes
- `/roadmap` roadmap
- `/docs/*` documentation, proxied to the independent docs deployment
- `/sdk/*` generated SDK API reference, served through the docs deployment
- `/plugins/*` plugin directory, proxied to the independent plugin deployment
- `/learn/*` learning resources, proxied to the independent learn deployment
- `/thanks/*` acknowledgements, proxied to the independent Thanks deployment while preserving the apex path
- `/market/*` permanent compatibility redirect to `/plugins/*`

`PROTOTYPE-NOTES.md`, `docs/prototype.md`, and `placeholder/` are retained only as historical design material. They are not deployment instructions and must not be used for the canonical `turboism.dev` deployment.
