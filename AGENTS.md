<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Preview Rules

- When starting a preview server for the user, also start a public tunnel and share the tunnel URL. Do not provide only `localhost`, `127.0.0.1`, or `0.0.0.0`.
- Prefer a production-like preview server plus tunnel when practical.
- If using `next dev` through a tunnel, add the active tunnel host to `allowedDevOrigins` in `next.config.ts` so dev assets and HMR are not blocked by Next.js origin checks.

## Local Verification

Run these checks locally before pushing so agent runs match CI:

- Unit tests, typecheck, and lint:
  ```bash
  node --test src/brand/brand.test.mjs src/brand/qq.test.mjs src/brand/qq-explicit.test.mjs
  npx --no-install tsx --test tests/site-copy.test.ts
  npm run release:check
  ```
- Production build and browser verification (all 12 viewport/locale combinations for homepage, sponsor, and explicit QQ interactions):
  ```bash
  npm run build
  npm run start > /tmp/turboism-next.log 2>&1 &
  SERVER_PID=$!
  trap 'kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true' EXIT
  node scripts/verify-qq-explicit.mjs
  node scripts/verify-mobile-home.mjs
  ```
  If Playwright is installed in an isolated directory or using a system Chromium binary, set `PLAYWRIGHT_MODULE` and `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` accordingly.
