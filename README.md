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
- Hosted on Vercel; the project owning `turboism.dev` and `www.turboism.dev` is pinned in `.github/workflows/deploy-vercel.yml`
- Independent docs, plugin, and learning services mounted through path-preserving rewrites in `vercel.json`
- An OpenNext build for Cloudflare Workers is kept as an inactive alternative (see [Cloudflare Workers](#cloudflare-workers-inactive))

## Development

```bash
npm ci
npm run dev
```

Run the checks that gate every production deployment:

```bash
npm run release:check
```

To exercise the production build locally, run `npm run build && npm run start` (served on `http://127.0.0.1:3000`). The download browser checks (`scripts/verify-downloads-*.mjs`) read `SITE_ORIGIN`, default to that address, and need Playwright (`PLAYWRIGHT_MODULE` points at an installed copy).

## Production deployment

`.github/workflows/deploy-vercel.yml` is the production deployment path. Every push to `main` (or a manual run of the workflow) ships to production; there is no approval step. The `production-cutover` environment it uses has no protection rules. It requires the repository secret `VERCEL_TOKEN`.

The workflow, in order:

1. Install locked dependencies and run `release:check`.
2. `vercel pull` and `vercel build --prod` for the existing project.
3. Start the built app and run the browser checks: homepage, typography, mobile home, download page against fixtures (including rejection of retired formats), QQ navigation, and download counts.
4. Record the deployment currently serving `turboism.dev` as the rollback target.
5. Upload the build as a staged production deployment without moving domains (`vercel deploy --prebuilt --prod --skip-domain`) and verify it with `scripts/verify-vercel-stage.mjs`.
6. Promote the staged deployment (`vercel promote`).
7. Verify the public `https://turboism.dev` with the same browser checks.
8. If promotion or the public verification fails, restore the recorded previous deployment (`vercel rollback`), unless another deployment has replaced the staged one in the meantime.

Runs are serialized (`concurrency` group `turboism-www-vercel-production`, nothing is cancelled). To roll back by hand, use `vercel rollback <deployment>` against the same project.

## Release data on `/download`

`/download` is rendered on every request (`force-dynamic`, no HTTP caching) from the release API:

- `https://api.turboism.dev/v1/releases/stable.json`, `beta.json` and `nightly.json`
- download counts for the selected release (see `src/components/use-download-counts.ts`)

Download statistics are owner-only. The page renders them only when the request carries a valid
Plugin Directory session cookie (`turboism_plugin_session`) whose GitHub login appears in the
allowlist. Visitors receive no numbers and the browser requests no statistics endpoint.

Required environment variables:

- `AUTH_SESSION_SECRET` — the same value the Plugin Directory deployment uses to seal sessions.
- `DOWNLOAD_COUNTS_OWNER_LOGIN` — comma-separated GitHub logins allowed to see the statistics.

Sign in once at `https://turboism.dev/plugins/dashboard`; the cookie is host-wide with
`Path=/`, so `/download` reads it directly. When either variable is missing, every visitor
including the owner sees the page without statistics.

The contract is documented in `public/download/update-api.md`. The document is validated strictly in `src/lib/releases/client.mjs`: exact asset set, checksums and URLs, channel and version consistency. The legacy `updates.turboism.dev` metadata is never queried by this page.

Failure handling (`loadUpdateDocument` and `src/lib/releases/resilient.mjs`):

- Every failure is logged as `[releases] <channel> <CODE>` and shown with a matching message in all four locales. Codes: `BLOCKED` (browser challenge), `TIMEOUT`, `NETWORK`, `HTTP_ERROR`, `INVALID_RESPONSE`, `SYNC_UNAVAILABLE` (the API reports it), `ABORTED`.
- Timeouts, network errors, 5xx and 429 are retried once; each attempt is limited to 10 seconds.
- For transport-level failures only (`TIMEOUT`, `NETWORK`, `HTTP_ERROR`, `BLOCKED`, `SYNC_UNAVAILABLE`), the page serves the last release that passed validation, for up to 24 hours. This memory is per server instance and per browser tab, so a cold instance has no fallback.
- Data that fails validation (`INVALID_RESPONSE`) fails closed: the page shows the unavailable state and discards any remembered release. A channel reported as `not_published` also clears it.

Never add hard-coded release metadata or an unverified fallback.

## Public verification

Run the standalone verifier against production or an explicit staged origin:

```bash
npm run verify:production

SITE_ORIGIN=https://staged.example.com npm run verify:deployment
```

It checks that `/` links to `/download` and is not the retired placeholder, that the mounted docs, plugin, learn and thanks sites respond, that `/download` never exposes the old preview release, and that the page lists every asset name and SHA-256 of the stable release returned by the API. The deployment workflow itself runs the browser checks listed above rather than this script.

## Cloudflare Workers (inactive)

`wrangler.jsonc`, `open-next.config.ts`, and `scripts/cloudflare-cutover.mjs` describe an inactive migration to Cloudflare Workers through OpenNext, with an R2-backed incremental cache and a Durable Object revalidation queue. It has never completed a deployment, and the `production-preview` and `production-cutover` environments define no Cloudflare variables or secrets. `npm run release:build` and `npm run preview:cloudflare` still build and run the Worker locally; the former Cloudflare deployment workflow has been removed from `.github/workflows/` and remains available in git history.

To revive it, restore the workflow from git history, define `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (and `CLOUDFLARE_WORKERS_SUBDOMAIN` on `production-preview`), make sure the R2 bucket `turboism-www-next-cache` exists, and plan the DNS cutover: record the existing apex DNS target and TTL, keep the active record in place during the build and `workers.dev` verification, remove a conflicting apex record only immediately before approving the first cutover, and have the old CNAME restoration command ready. Do not make it the production path until Vercel is deliberately retired.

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

`PROTOTYPE-NOTES.md` and `docs/prototype.md` are retained only as historical design material. They are not deployment instructions and must not be used for the canonical `turboism.dev` deployment.
