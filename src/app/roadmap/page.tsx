import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { roadmap } from "@/data/roadmap";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Roadmap",
  description: "What is planned now, next, and later for Turboism.",
  path: "/roadmap",
});

const sections = [
  { key: "now", label: "Now", color: "bg-primary text-primary-foreground" },
  { key: "next", label: "Next", color: "bg-secondary text-secondary-foreground" },
  { key: "later", label: "Later", color: "bg-muted text-muted-foreground" },
  {
    key: "experimental",
    label: "Experimental",
    color: "bg-destructive text-destructive-foreground",
  },
] as const;

export default function RoadmapPage() {
  return (
    <PageShell>
      <section className="container mx-auto px-4 py-16">
        <h1 className="mb-8 text-3xl font-bold tracking-tight">Roadmap</h1>
        <div className="grid gap-6 md:grid-cols-2">
          {sections.map((section) => (
            <Card key={section.key}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Badge className={section.color}>{section.label}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
                  {roadmap[section.key].map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
