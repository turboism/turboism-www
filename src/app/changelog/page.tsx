import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { changelog } from "@/data/changelog";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Release history and notable changes in Turboism.",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  return (
    <PageShell>
      <section className="container mx-auto px-4 py-16">
        <h1 className="mb-8 text-3xl font-bold tracking-tight">Changelog</h1>
        <div className="space-y-8">
          {changelog.map((entry) => (
            <div key={entry.version} className="border-l-2 border-primary pl-6">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-semibold">{entry.version}</h2>
                <span className="text-sm text-muted-foreground">{entry.date}</span>
              </div>
              <p className="mt-1 font-medium">{entry.title}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
                {entry.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
