# Turboism update API v1

## Endpoints

- GET /api/v1/releases/stable.json — stable only (default website channel)
- GET /api/v1/releases/beta.json — explicitly published prereleases only
- HEAD uses the same status and headers without a body; OPTIONS is supported

The endpoints are public and require no login, token, cookies or browser challenge.
They return JSON, never an installer. Download files directly from a listed source.

## Status contract

All documents contain `schemaVersion: 1`, `channel` and `status`.

- HTTP 200, `status: ready`: `release` contains version, tag, publishedAt,
  sourceRevision, manifest URL + SHA-256, provenance, optional notes and four assets.
- HTTP 200, `status: not_published`, `release: null`: the channel explicitly says
  it has no release. This is not inferred from 404, a timeout or a missing object.
- HTTP 503, `status: unavailable`, `release: null`, `error.code`: metadata could
  not be retrieved or verified. `Retry-After: 60`; do not report "up to date".
- HTTP 404, `error.code: UNKNOWN_CHANNEL`: unsupported channel or path.
- Unsupported methods return HTTP 405.

`ready` and `not_published` include a UTC `updatedAt`. A ready release includes:

```
release.version / tag / publishedAt / sourceRevision
release.manifest.url / sha256
release.provenance.repository / workflow / runId / runAttempt
release.githubReleaseUrl / changelogUrl
release.notes                     string or null; Markdown as text, not trusted HTML
release.compatibility             null until compatibility evidence is available
release.assets[]                  exactly four installers/archives
  name / key / url / mediaType / size / sha256
  kind                            windows-installer | java-installer | full | lite
  platform                        windows for EXE, otherwise null (not a support claim)
  architecture                    null (not guessed from filename)
  sources[]                       {id: updates|github, url}
  checksum                        sidecar name/key/url/mediaType/size/sha256
```

Unknown nullable compatibility or architecture must not be interpreted as tested
support for every platform. SHA-256 integrity metadata is not a digital signature,
code signing certificate or notarization. HTTPS and the official origin remain
part of the trust boundary. Clients should reject non-HTTPS/untrusted sources and
verify downloaded size and SHA-256 before installation. Never disable certificate
validation to work around a failed request.

## Client behavior

Store the selected channel explicitly; never switch stable users to beta.
Compare canonical SemVer, not strings: beta.10 > beta.2 and 1.2.3 > 1.2.3-beta.10.
Do not automatically downgrade when switching from beta to stable. Save the ETag
from HTTP 200 and send If-None-Match on the next request. HTTP 304 means reuse the
previous document, not that the installed client is current. Re-check its version.
Network failures and HTTP 503 mean the update result is unknown. Retry with
backoff and honor Retry-After. Do not poll more often than needed at app startup.

Try the Updates source first and the canonical GitHub source on failure, verifying
the same expected size/hash for either. Range/resume is only valid for identical
bytes (use ETag/If-Range); restart a partial file when the identity differs.
The API deliberately does not automatically replace files in a running Cubism
process. Close the application and preserve backups through the installer flow.

## Underlying v2 metadata

Existing stable clients remain compatible with:
https://updates.turboism.dev/turboism/channels/stable/latest.json

Beta adds the corresponding `/turboism/channels/beta/latest.json`.
Each populated pointer binds the raw bytes of the immutable version-specific
`release.json` using `releaseManifestSha256`; all eight canonical artifacts and
source workflow identities are validated. A not-yet-published channel must be
represented by an explicit v2 marker, not an invented version:

```json
{"schemaVersion":2,"channel":"beta","status":"not_published","updatedAt":"2026-09-09T00:00:00.000Z"}
```

That timestamp is an example; the publisher must use the actual write time.
The public API is read-only and does not create missing upstream objects.

## Service operations

Use an official custom domain and pre-mirror the same immutable files to R2; do
not use untrusted GitHub proxies or make the website stream large binaries.
Cloudflare global delivery is not a mainland-China CDN guarantee. Test downloads
on actual mainland ISPs before describing a source as an accelerated China route.

Exclude the exact public update JSON and binary read paths from browser-only
challenges while preserving rate limits and other applicable protections. Some
Cloudflare products (notably Bot Fight Mode) do not support per-rule Skip; inspect
the matching security event instead of disabling every protection across the zone.
The initial implementation found HTTP 403 challenge HTML on the Updates domain.
Until the upstream is accessible and valid metadata is published, 503/unavailable
is the correct client-facing response, even when the download website itself works.

Reference documentation:
- https://developers.cloudflare.com/r2/buckets/public-buckets/
- https://developers.cloudflare.com/waf/custom-rules/skip/options/
- https://semver.org/
