# Turboism Site

Product and download site for Turboism, a Java Agent and plugin framework for Live2D Cubism Editor.

Canonical public routes:

- Product: <https://turboism.dev>
- Documentation: <https://turboism.dev/docs>
- SDK API reference: <https://turboism.dev/sdk>
- Plugin directory: <https://turboism.dev/plugins>
- Acknowledgements: <https://turboism.dev/thanks> (served by the independent Thanks deployment)

Independent services remain on subdomains:

- Release delivery: <https://updates.turboism.dev>

## Stack

- Next.js 16 and React 19
- TypeScript and Tailwind CSS
- Hosted on Vercel; the project owning `turboism.dev` and `www.turboism.dev` is pinned in `.github/workflows/deploy-vercel.yml`
- Independent docs, plugin, and thanks services mounted through path-preserving rewrites in `vercel.json`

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

Production is built by the Vercel Git integration: every push to `main` is built and deployed by the Vercel project that owns `turboism.dev` and `www.turboism.dev`.

`.github/workflows/deploy-vercel.yml` is the manual, fully verified cutover, run with `gh workflow run deploy-vercel.yml --ref main`. It no longer runs on push, so it never competes with the Git integration for the domain. It requires the repository secret `VERCEL_TOKEN`, has no approval step, and its `production-cutover` environment has no protection rules. Both paths spend the same Vercel deployment quota, so a manual run consumes a deployment the Git integration would otherwise use.

The workflow runs in two jobs:

1. `build-and-verify` installs locked dependencies, runs `release:check`, runs `vercel pull` and `vercel build --prod` for the existing project, starts the built app for the browser checks (homepage, typography, mobile home, download page against fixtures including rejection of retired formats, QQ navigation, and download counts), and records the build id that staging must reuse. Its `concurrency` group is `turboism-www-vercel-build` with `cancel-in-progress: true`, so a newer run cancels a build that is still verifying.
2. `deploy-and-promote` rebuilds that same commit (`vercel pull` and `vercel build --prod`, because `vercel deploy --prebuilt` inspects `.next`), records the deployment currently serving `turboism.dev` as the rollback target, uploads the build as a staged production deployment without moving domains (`vercel deploy --prebuilt --prod --skip-domain`) and verifies it with `scripts/verify-vercel-stage.mjs`, promotes it (`vercel promote`), verifies the public `https://turboism.dev` with the same browser checks, and restores the recorded previous deployment (`vercel rollback`) if promotion or the public verification fails, unless another deployment has replaced the staged one in the meantime. Its `concurrency` group is `turboism-www-vercel-production` with `cancel-in-progress: false`, so promotions queue instead of interrupting each other and are never cancelled mid-flight.

Only builds are cancelled, and only on the build stage; a promotion that has started always finishes. To roll back by hand, use `vercel rollback <deployment>` against the same project.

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

It checks that `/` links to `/download` and is not the retired placeholder, that the mounted docs, plugin and thanks sites respond, that `/download` never exposes the old preview release, and that the page lists every asset name and SHA-256 of the stable release returned by the API. The deployment workflow itself runs the browser checks listed above rather than this script.

Post-deployment cross-site language and QQ entry checks run automatically via `.github/workflows/verify-cross-site-live.yml` against `https://turboism.dev`. It listens for successful `Production` `deployment_status` events emitted by the Vercel Git integration (`vercel[bot]`) as well as successful manual runs of `.github/workflows/deploy-vercel.yml` (`workflow_run`), and can also be triggered on demand via `workflow_dispatch` (`gh workflow run verify-cross-site-live.yml --ref main`).

## Routes

- `/` product landing page
- `/download` verified stable release downloads
- `/changelog` release notes
- `/roadmap` permanent compatibility redirect to `/changelog`
- `/docs/*` documentation, proxied to the independent docs deployment
- `/sdk/*` generated SDK API reference, served through the docs deployment
- `/plugins/*` plugin directory, proxied to the independent plugin deployment
- `/thanks/*` acknowledgements, proxied to the independent Thanks deployment while preserving the apex path
- `/market/*` permanent compatibility redirect to `/plugins/*`

`PROTOTYPE-NOTES.md` and `docs/prototype.md` are retained only as historical design material. They are not deployment instructions and must not be used for the canonical `turboism.dev` deployment.
