# Official release mirror publication

This tool mirrors an **already reviewed, already published** GitHub release into
an existing official R2 bucket. It does not build software, mint versions/tags,
create buckets, change DNS, modify GitHub Releases or bypass the product's gates.

Run `npm ci`, then `npx tsx scripts/releases/publish.ts --help`.
Default behavior is local validation only. Supply the reviewed v2 `release.json`,
the exact eight existing files, its separately reviewed SHA-256, the expected
source commit and successful candidate workflow run/attempt. `--updated-at` uses
canonical UTC with milliseconds. Local file hashes and checksum sidecars must
match; symbolic links, missing files and noncanonical names are rejected.

For a real publication, add `--publish` and the exact confirmation:
`--confirm publish:CHANNEL:VERSION:MANIFEST_SHA256`.
Do this only in the existing release service's protected publishing environment,
with one publisher per channel, not as an automatic consequence of a website push.

Required environment variables for that protected environment:
- R2_ACCOUNT_ID: the account owning the existing Updates bucket
- R2_BUCKET: its real bucket name, not the Worker binding name
- R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY: S3 object-read/write credentials scoped
  to that bucket, not Vercel credentials or a Cloudflare Global API Key
- GITHUB_TOKEN: optional evidence-read token when the GitHub API requires it

No token is printed. Do not put credentials in frontend environment variables or
commit them. The tool does not read/copy another repository's deployment secrets.

Publication revalidates the public GitHub release's channel and eight file
hashes/sizes, the exact successful candidate run/attempt and source-bound tag.
Immutable objects are written with `If-None-Match: *`, never overwritten. Existing
objects must have identical size/hash. After all objects are checked through S3,
unauthenticated official-domain manifest/hash and HTTP Range checks must pass.
Only then is the selected channel pointer updated using its previous ETag with
`If-Match`, or `If-None-Match: *` for a new channel. A concurrent publisher causes
a conflict, not a forced overwrite. Downgrades and same-version changed bytes fail.
Failures may leave new immutable files but do not advance the channel pointer.

The tool accepts beta versions such as `1.2.3-beta.1` only on the beta channel and
requires the corresponding GitHub release to be marked prerelease. It does NOT
change Turboism's current stable-only candidate builder. A genuine beta candidate
must first be produced and approved by the product release workflow. No synthetic
beta release is seeded, and no existing stable build is relabeled as beta.

Current infrastructure prerequisite: remove browser challenges from the public
Updates read endpoints. The initial unauthenticated checks received HTTP 403
challenge HTML. Until that is resolved, the public verification gate deliberately
prevents pointer promotion. R2 S3 credentials alone do not fix the WAF policy.

The current tool is tested with in-memory store adapters, not a real production
bucket. Production use still requires an actual reviewed release and configured
release-service access. See `public/download/update-api.md` for the read protocol.

References:
https://developers.cloudflare.com/r2/api/s3/api/
https://developers.cloudflare.com/r2/api/s3/extensions/
