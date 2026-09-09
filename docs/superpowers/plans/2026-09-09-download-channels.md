# Download channels implementation plan

> Execute task by task with regression tests and production verification.

**Goal:** A shared-style /download page and stable/beta update APIs backed by the same verified immutable release metadata.
**Architecture:** Keep Updates v2 and its immutable objects as the source of truth. Extend strict parsing for an explicitly selected beta channel; no automatic cross-channel or unverified fallback. Add a versioned public read-only API and a lightweight three-language UI. Publication prepares checked assets and promotes a pointer last, without rebuilding or editing prior releases.
**Tech stack:** existing Next 16.3.3 / React 19 / TypeScript / Node tests; existing Vercel production workflow. No extra UI dependencies.
**Spec:** User-approved design in this conversation (2026-09-09).

## Global constraints
- #6A5ACD / #EEE8AA / #FCFBF7, existing fonts and shared navigation. No flowers or OC.
- stable is default; beta is opt-in and must never become stable implicitly.
- Exact versioned paths, eight canonical artifacts, SHA-256 and source identity remain checked.
- Never fabricate a release, compatibility claim, download count or unsigned/signed status.
- Explicit not_published JSON is different from missing/unreachable/malformed metadata.
- Do not bypass the observed Cloudflare 403 challenge or weaken validation to make a button appear.
- Preserve existing routes, retired chat and deployed sponsor. No user data or release deletion.

## Tasks
1. Extend src/data/releases.ts and add src/lib/releases/version.ts. Write tests for stable/beta isolation, SemVer ordering, pointers, empty channels, wrong hashes, missing assets and 403/timeout handling. Run the original and new tests before/after edits.
2. Add src/lib/releases/response.ts and app/api/v1/releases/[channel]/route.ts. Return schema 1, deterministic ETag, HEAD/OPTIONS/CORS, Retry-After + no-store on failure; unknown channels 404. Unit test 200/304/503, no stale error 304, and no binary proxy.
3. Replace the /download view with a client presentation component using server-verified initial data and the same API on channel changes. Cookie/Accept-Language determine initial locale, user-selected locale persists. Provide four download cards, sidecar/hash details, source selection, retry, notes and docs links. Browser-check desktop/mobile, three locales, empty/error/ready fixture responses and abort races.
4. Add a manual release-mirror preparation/publishing script and contract guide. Verify real file bytes and checksum sidecars before creating a v2 manifest. Never overwrite immutable data; serialize publication and use conditional pointer promotion after public range/hash verification. Do not launch software publication without a particular reviewed release identity and configured R2 access.
5. Run release:check, production build and browser checks in the isolated branch. Review diffs, merge only a passing exact commit, await the existing Vercel deployment, then verify /download and both JSON endpoints unauthenticated. Report the actual upstream status, not merely the build status.

## Evidence boundary
Initial unauthenticated GitHub Actions probes of all Updates metadata URLs returned HTTP 403 managed-challenge HTML. Website code cannot fix a zone WAF rule. R2 publishing and any client-facing update success require a machine-readable response from that existing service. A friendly website error is not a successful release publication.
