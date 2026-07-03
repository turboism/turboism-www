import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlaceholderImage } from "@/components/placeholder-image";
import { releases } from "@/data/releases";

export function DownloadCard() {
  const latest = releases[0];

  return (
    <section className="container mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <h2 className="text-3xl font-bold tracking-tight font-mono glow-text-blue">
          Download
        </h2>
        <p className="mt-3 text-muted-foreground">
          Latest preview build and compatibility notes.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
        <PlaceholderImage
          label="Editor Preview"
          width={560}
          height={320}
          className="mx-auto w-full max-w-md lg:max-w-full"
        />
        <Card className="border-border-subtle bg-surface-glass backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle className="font-mono text-foreground">Latest Release</CardTitle>
              <Badge className="border-primary/30 bg-primary/10 text-primary">
                {latest.channel}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{latest.version}</span>
              <span>•</span>
              <span>{latest.date}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Compatibility: {latest.compatibility.join(", ")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button render={<a
                    href={latest.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  />}>
                GitHub Releases
              </Button>
              <Button variant="outline" render={<Link href={latest.notesUrl} />}>
                Changelog
              </Button>
            </div>
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive-foreground">
              <strong>Warning:</strong> Turboism is currently in preview.
              Please backup your Cubism project before using runtime
              modification or automation features.
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
