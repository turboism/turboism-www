export interface TurboismPlugin {
  id: string;
  name: string;
  description: string;
  author: string;
  version?: string;
  status: "planned" | "experimental" | "preview" | "stable" | "deprecated";
  tags: string[];
  repository?: string;
  documentation?: string;
  downloadUrl?: string;
}

export const plugins: TurboismPlugin[] = [
  {
    id: "runtime-inspector",
    name: "Runtime Inspector",
    description: "Inspect Cubism runtime state through Turboism Host API.",
    author: "Turboism",
    status: "planned",
    tags: ["runtime", "debug", "host-api"],
    repository: "https://github.com/turboism/runtime-inspector",
    documentation: "/docs/host-api",
  },
  {
    id: "automation-replay",
    name: "Automation Replay",
    description: "Record and replay editor operations.",
    author: "Turboism",
    status: "experimental",
    tags: ["automation", "replay"],
    repository: "https://github.com/turboism/automation-replay",
  },
  {
    id: "mapping-editor",
    name: "Mapping Editor",
    description: "Visual editor for Cubism symbol mapping profiles.",
    author: "Turboism",
    status: "planned",
    tags: ["mapping", "tooling"],
  },
];
