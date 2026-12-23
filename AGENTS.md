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

Run these checks locally before pushing so agent runs match `.github/workflows/ci.yml`:

- Brand tests, unit tests, typecheck, and lint (`release:check` includes `test:brand`):
  ```bash
  npm run test:brand
  npm run release:check
  ```
- Production Next.js build and browser verification:
  ```bash
  npm run build
  npm run start > /tmp/turboism-next.log 2>&1 &
  SERVER_PID=$!
  trap 'kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true' EXIT
  SITE_NAME=www node scripts/verify-site-language.mjs
  node scripts/verify-violet-browser.mjs
  node scripts/verify-violet-typography.mjs
  node scripts/verify-qq-explicit.mjs
  node scripts/verify-mobile-home.mjs
  ```
  If Playwright is installed in an isolated directory or using a system Chromium binary, set `PLAYWRIGHT_MODULE` and `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` accordingly.

## Commit Attribution

- Do not add AI coding agent `Co-authored-by` trailers (such as Claude, Copilot, Cursor, Codex, Gemini, Aider, Devin, DeepSeek, GLM, OpenHands, or Sisyphus) to commit messages.
- Human `Co-authored-by` trailers and commits from accepted workspace bots (`google-labs-stitch[bot]`, `github-actions[bot]`, `turboism-plugin-directory[bot]`, `turboism[bot]`, and `turboism-agent`) are allowed.
- Install the local `commit-msg` hook via `pre-commit` to enforce this policy before commits are created:
  ```bash
  pre-commit install --hook-type commit-msg
  ```
- Run or test the hook directly:
  ```bash
  pre-commit run --hook-stage commit-msg --commit-msg-filename .git/COMMIT_EDITMSG
  node scripts/check-commit-msg.mjs .git/COMMIT_EDITMSG
  node scripts/check-commit-msg.mjs --strip .git/COMMIT_EDITMSG
  ```
  Set `TURBOISM_STRIP_COAUTHOR=1` to automatically strip matching AI co-author trailers in the `commit-msg` hook instead of rejecting the commit.
