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

- Workflow pinning audit (checks `.github/workflows/` for `*-latest` runners, non-SHA tags, and blocked Node 20 action SHAs):
  ```bash
  python3 scripts/check-workflows.py
  ```
- Formatting, lint, typecheck, brand tests, unit tests, and full release check (`release:check` runs `test:brand`, unit tests, `typecheck`, `lint`, and `format:check`):
  ```bash
  npm run format:check
  npm run lint
  npm run typecheck
  npm run release:check
  ```
- Auto-format files with Prettier:
  ```bash
  npm run format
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

## Commit Attribution and Git Hooks

- Do not use AI coding agent identities (`aider`, `amp`, `claude`, `cline`, `codex`, `copilot`, `cursor`, `deepseek`, `devin`, `gemini`, `glm`, `kiro`, `mistral`, `openhands`, `sisyphus`, `vibe`, `windsurf`) or AI vendor email domains (`aider.chat`, `all-hands.dev`, `ampcode.com`, `anthropic.com`, `cline.bot`, `codeium.com`, `cognition.ai`, `cursor.com`, `deepseek.com`, `mistral.ai`, `openai.com`, `zhipuai.cn`) in Git author/committer identities or `Co-authored-by` trailers.
- Human identities, human `Co-authored-by` trailers, and accepted workspace bots (`google-labs-stitch[bot]`, `github-actions[bot]`, `turboism-plugin-directory[bot]`, `turboism[bot]`, and `turboism-agent`) remain permitted.
- `npm install` automatically configures `core.hooksPath` to `.githooks` via the `prepare` script in local Git checkouts. The versioned `.githooks/pre-commit` hook runs Prettier and ESLint checks, `.githooks/commit-msg` enforces this attribution policy at commit time, and `.githooks/pre-push` scans all outgoing commits before push. To activate them manually, run:
  ```bash
  git config core.hooksPath .githooks
  ```
- Note: setting `core.hooksPath` overrides `.git/hooks/`.
