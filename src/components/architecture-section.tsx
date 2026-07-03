import { PlaceholderImage } from "@/components/placeholder-image";

const layers = [
  {
    name: "Third-party Mod Layer",
    desc: "Third-party plugins, extensions, and experiments.",
  },
  {
    name: "Built-in Feature Layer",
    desc: "Official features like Runtime Inspector and Automation.",
  },
  {
    name: "Turboism Framework Layer",
    desc: "EventBus, Registry, ContextService, and plugin lifecycle.",
  },
  {
    name: "Cubism Adaptation Layer",
    desc: "Version differences, obfuscated symbols, reflection bridge, and host docking.",
  },
  {
    name: "Live2D Cubism Editor",
    desc: "The host application that Turboism attaches to.",
  },
];

export function ArchitectureSection() {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <h2 className="text-3xl font-bold tracking-tight font-mono glow-text-blue">
          Architecture
        </h2>
        <p className="mt-3 text-muted-foreground">
          Four layers between the editor and third-party extensions.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
        <PlaceholderImage
          label="Architecture Diagram"
          width={560}
          height={320}
          className="mx-auto w-full max-w-md lg:max-w-full"
        />
        <div className="space-y-4">
          {layers.map((layer, index) => (
            <div
              key={layer.name}
              className="group rounded-xl border border-border-subtle bg-surface-glass p-5 backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-surface-glass-hover hover:shadow-glow-blue-architecture"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary ring-1 ring-primary/30">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold font-mono text-foreground group-hover:text-primary transition-colors">
                    {layer.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">{layer.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
