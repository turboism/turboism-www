import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlaceholderImage } from "@/components/placeholder-image";
import { roadmap } from "@/data/roadmap";

const sections = [
  { key: "now", label: "Now", color: "text-primary" },
  { key: "next", label: "Next", color: "text-muted-foreground" },
  { key: "later", label: "Later", color: "text-muted-foreground" },
  { key: "experimental", label: "Experimental", color: "text-destructive" },
] as const;

export function RoadmapSection() {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <h2 className="text-3xl font-bold tracking-tight font-mono glow-text-blue">
          Roadmap
        </h2>
        <p className="mt-3 text-muted-foreground">
          What we are working on and what comes after.
        </p>
      </div>

      <PlaceholderImage
        label="Roadmap Timeline"
        width={1200}
        height={200}
        className="mx-auto mb-8 w-full max-w-4xl"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => (
          <Card
            key={section.key}
            className="border-border-subtle bg-surface-glass backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-surface-glass-hover"
          >
            <CardHeader>
              <CardTitle className={`text-lg font-mono ${section.color}`}>
                {section.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {roadmap[section.key].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
