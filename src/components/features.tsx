import { Box, Code, Cpu, Layers, Workflow, Zap } from "lucide-react";

const features = [
  {
    name: "Java Agent Architecture",
    description: "Deeply integrates into Live2D Cubism Editor using Java Agent instrumentation, unlocking APIs previously inaccessible.",
    icon: Cpu,
  },
  {
    name: "Modular Plugins",
    description: "Build specific features as independent plugins. Load, unload, and manage them dynamically at runtime.",
    icon: Layers,
  },
  {
    name: "Workflow Automation",
    description: "Automate repetitive tasks, parameter syncing, and physics configuration with simple Java scripts.",
    icon: Workflow,
  },
  {
    name: "Developer Friendly API",
    description: "Clean, strongly-typed Java API wrapping complex internal Cubism structures into intuitive objects.",
    icon: Code,
  },
  {
    name: "High Performance",
    description: "Zero overhead when inactive. Bytecode manipulation ensures your plugins run at native Java speeds.",
    icon: Zap,
  },
  {
    name: "Rich UI Components",
    description: "Inject custom Swing/AWT UI components directly into the editor's workspace seamlessly.",
    icon: Box,
  },
];

export function Features() {
  return (
    <section className="bg-slate-50 py-24 sm:py-32">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-base font-semibold leading-7 text-primary">Unleash the Editor</h2>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to build powerful extensions
          </p>
          <p className="mt-6 text-lg leading-8 text-slate-600">
            Turboism provides a robust foundation for building advanced tooling around Live2D workflows.
          </p>
        </div>
        
        <div className="mx-auto mt-16 max-w-7xl sm:mt-20 lg:mt-24">
          <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-10 lg:max-w-none lg:grid-cols-3 lg:gap-y-16">
            {features.map((feature) => (
              <div key={feature.name} className="relative bg-white p-8 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md hover:border-blue-100 hover:-translate-y-1 group">
                <dt className="text-base font-semibold leading-7 text-slate-900">
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 group-hover:bg-blue-100 transition-colors">
                    <feature.icon className="h-6 w-6 text-blue-600" aria-hidden="true" />
                  </div>
                  {feature.name}
                </dt>
                <dd className="mt-2 text-base leading-7 text-slate-600">{feature.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
