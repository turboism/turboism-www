import {
  ArrowDownToLine,
  CheckCircle2,
  ExternalLink,
  FileArchive,
  FileCheck2,
  Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  artifactGuidance,
  artifactKind,
  formatArtifactSize,
  type ReleaseData,
} from "@/data/releases";
import { downloadCopy } from "@/components/download-copy";
import type { Language } from "@/lib/i18n";
import type { ReleaseCompatibility } from "@/lib/releases/client.mjs";
import { selectReleaseCompatibility } from "@/lib/releases/release-details.mjs";

export function DownloadCard({
  data,
}: {
  data: ReleaseData & { compatibility?: ReleaseCompatibility | null; lang?: Language };
}) {
  const { release, counts, countsAsOf, compatibility = null, lang = "en" } = data;
  const text = downloadCopy[lang];
  const compat = selectReleaseCompatibility({ compatibility }, lang);
  const published = new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(release.publishedAt));

  return (
    <>
      <section className="container mx-auto px-4 pb-10 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            Stable release
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Turboism {release.version}
          </h1>
          <p
            className="mt-3 text-sm font-medium text-slate-700"
            data-release-compatibility={compat.hasDetails ? "ready" : "fallback"}
          >
            <span data-compatibility-summary>
              {compat.summary ?? text.compatibility}
            </span>{" "}
            <a
              data-compatibility-link
              href={compat.matrixUrl}
              className="text-blue-600 underline underline-offset-2"
            >
              {text.compatibilityDetails}
            </a>
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            Choose an installer for a guided setup, or a portable archive when
            you need direct control over the files. Every artifact is served
            from Turboism Updates with published integrity metadata.
          </p>
        </div>

        <Card className="mx-auto mt-10 max-w-5xl border-slate-200 bg-white/80 shadow-xl shadow-blue-950/5 backdrop-blur-sm">
          <CardContent className="grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-4 lg:p-8">
            <dl className="contents">
              <ReleaseFact label="Version" value={release.tag} />
              <ReleaseFact label="Published" value={`${published} UTC`} />
              <ReleaseFact
                label="Source revision"
                value={release.sourceRevision.slice(0, 12)}
                mono
              />
              <ReleaseFact
                label="Build provenance"
                value={`Actions run ${release.provenance.runId} · attempt ${release.provenance.runAttempt}`}
              />
            </dl>
          </CardContent>
        </Card>

        <div className="mx-auto mt-6 flex max-w-5xl flex-wrap justify-center gap-3">
          <Button
            size="lg"
            className="rounded-full px-6"
            render={
              <a
                href={release.changelogUrl}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            Release notes
            <ExternalLink aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="rounded-full px-6"
            render={
              <a
                href={release.githubReleaseUrl}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            GitHub release
            <ExternalLink aria-hidden="true" />
          </Button>
        </div>
      </section>

      <section
        className="container mx-auto px-4 pb-16 sm:px-6 lg:px-8"
        aria-labelledby="release-files-heading"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="release-files-heading"
                className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
              >
                Release files
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Eight immutable files: four installers or archives and their
                matching SHA-256 checksum sidecars.
              </p>
            </div>
            <p className="text-sm text-slate-500">
              Counts are initiated download requests, not unique users or
              completed downloads.
            </p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            {release.assets.map((artifact) => (
              <Card
                key={artifact.key}
                className="border-slate-200 bg-white/85 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-500/20"
              >
                <CardHeader className="gap-4 sm:grid-cols-[1fr_auto]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="border-blue-200 bg-blue-50 text-blue-700">
                        {artifactKind(artifact.name)}
                      </Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {formatArtifactSize(artifact.size)}
                      </span>
                    </div>
                    <CardTitle className="mt-3 break-all text-base font-semibold text-slate-950 sm:text-lg">
                      {artifact.name}
                    </CardTitle>
                  </div>
                  <FileIcon name={artifact.name} />
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="min-h-12 text-sm leading-6 text-slate-600">
                    {artifactGuidance(artifact.name)}
                  </p>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="flex items-start gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <FileCheck2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      SHA-256
                    </div>
                    <code className="mt-2 block break-all font-mono text-xs leading-5 text-slate-700">
                      {artifact.sha256}
                    </code>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <DownloadCount count={counts[artifact.key]} />
                    <Button
                      className="w-full rounded-full sm:w-auto"
                      render={
                        <a
                          href={artifact.url}
                          aria-label={`Download ${artifact.name}, ${formatArtifactSize(artifact.size)}`}
                        />
                      }
                    >
                      <ArrowDownToLine aria-hidden="true" />
                      Download
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <div className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-5 text-sm leading-6 text-blue-950">
              <Info className="mt-0.5 size-5 shrink-0 text-blue-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">Verify before installation</p>
                <p className="mt-1 text-blue-900/80">
                  Compare the downloaded file with the SHA-256 value above or
                  use its matching <code className="font-mono">.sha256</code>{" "}
                  sidecar. Published files are not code-signed or notarized.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm leading-6 text-amber-950">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">Preview safety</p>
                <p className="mt-1 text-amber-900/80">
                  Back up Cubism projects before enabling runtime modification
                  or automation features. Windows is the primary Cubism host
                  platform for this release.
                </p>
              </div>
            </div>
          </div>

          {countsAsOf !== null ? (
            <p className="mt-4 text-center text-xs text-slate-400">
              Download request counts last updated{" "}
              {new Intl.DateTimeFormat("en", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              }).format(new Date(countsAsOf))}{" "}
              UTC.
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}

export function DownloadUnavailable() {
  return (
    <section className="container mx-auto px-4 py-20 sm:px-6 lg:px-8">
      <Card className="mx-auto max-w-2xl border-slate-200 bg-white/85 text-center shadow-xl shadow-blue-950/5 backdrop-blur-sm">
        <CardContent className="flex flex-col items-center px-6 py-12 sm:px-12">
          <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FileArchive className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-950">
            Downloads temporarily unavailable
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-slate-600 sm:text-base">
            The current stable release metadata could not be verified. No
            cached preview version or unverified download link is being shown.
            Please try again shortly.
          </p>
          <Button
            variant="outline"
            size="lg"
            className="mt-7 rounded-full px-6"
            render={<a href="/download" />}
          >
            Try again
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}

function ReleaseFact({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </dt>
      <dd className={`mt-2 break-words text-sm font-medium text-slate-900 ${mono ? "font-mono" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

function FileIcon({ name }: { name: string }) {
  const checksum = name.toLowerCase().endsWith(".sha256");
  const Icon = checksum ? FileCheck2 : FileArchive;
  return (
    <div className="hidden size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex">
      <Icon className="size-5" aria-hidden="true" />
    </div>
  );
}

function DownloadCount({ count }: { count: number | undefined }) {
  if (count === undefined) {
    return (
      <span className="text-xs text-slate-400">
        Download request count unavailable
      </span>
    );
  }

  return (
    <span className="text-xs text-slate-500">
      <span className="font-semibold tabular-nums text-slate-800">
        {new Intl.NumberFormat("en").format(count)}
      </span>{" "}
      initiated download {count === 1 ? "request" : "requests"}
    </span>
  );
}
