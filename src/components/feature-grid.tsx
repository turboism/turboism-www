import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { features } from "@/data/features";

export function FeatureGrid() {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <h2 className="text-3xl font-bold tracking-tight font-mono glow-text-blue">
          Capabilities
        </h2>
        <p className="mt-3 text-muted-foreground">
          Building blocks for advanced Cubism Editor workflows.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Card
            key={feature.title}
            className="group border-border-subtle bg-surface-glass backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-surface-glass-hover hover:shadow-glow-blue-card"
          >
            <CardHeader>
              <CardTitle className="text-lg font-mono text-foreground group-hover:text-primary transition-colors">
                {feature.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
