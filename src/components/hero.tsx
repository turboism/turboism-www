import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/data/site";

const codeSnippet = `import dev.turboism.Turboism;
import dev.turboism.plugin.Plugin;

public class MyPlugin extends Plugin {
    @Override
    public void onAttach() {
        HostAPI api = Turboism.getHost();
        api.onSelectionChanged(this::syncParams);
    }

    private void syncParams(Model model) {
        model.parameter(" mouth ").set(model.parameter(" LipSync ").value());
    }
}`;

export function Hero() {
  return (
    <section className="container mx-auto flex min-h-screen flex-col justify-center px-4 py-24 md:py-32">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 translate-y-16 md:translate-y-20">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
            <Badge className="border-primary/30 bg-primary/10 text-primary hover:bg-primary/15">
              Preview
            </Badge>
            <Badge variant="outline" className="border-border-soft text-muted-foreground">
              Java Agent
            </Badge>
            <Badge variant="outline" className="border-border-soft text-muted-foreground">
              Plugin Framework
            </Badge>
            <Badge variant="outline" className="border-border-soft text-muted-foreground">
              Live2D Cubism
            </Badge>
          </div>

          <h1 className="max-w-4xl text-4xl font-bold tracking-tight font-mono glow-text-blue sm:text-5xl md:text-6xl">
            Extend and automate{" "}
            <span className="text-primary">Live2D Cubism Editor</span>
            <br className="hidden sm:block" /> with Java plugins
          </h1>

          <p className="mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            Turboism is a Java Agent & Plugin Framework for Live2D Cubism Editor.
            Build, inspect, and automate editor workflows through a modular
            runtime architecture.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button
              size="lg"
              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow-blue-button hover:shadow-glow-blue-button-hover"
              render={<Link href="/download" />}
            >
              Download Preview
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-border-medium bg-surface-glass-weak text-foreground hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
              render={<a href={siteConfig.links.docs} />}
            >
              View Docs
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="text-muted-foreground hover:text-foreground hover:bg-secondary"
              render={
                <a
                  href={siteConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              GitHub
            </Button>
          </div>
        </div>

        <div className="w-full overflow-hidden rounded-xl border border-border-soft bg-surface-code shadow-glow-blue-hero backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-border-subtle bg-surface-glass-strong px-4 py-2">
            <div className="h-3 w-3 rounded-full bg-red-500/80" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
            <div className="h-3 w-3 rounded-full bg-green-500/80" />
            <span className="ml-2 text-xs text-muted-foreground font-mono">MyPlugin.java</span>
          </div>
          <pre className="overflow-x-auto p-4 text-left text-sm font-mono leading-relaxed">
            <code className="language-java">
              {codeSnippet.split("\n").map((line, i) => (
                <span key={i} className="block">
                  <span className="select-none text-line-number mr-4">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    dangerouslySetInnerHTML={{
                      __html: line
                        .replace(/(import|public|class|extends|void|return|if|else|for|while|new|this|private|final|static)/g, '<span class="text-primary">$1</span>')
                        .replace(/(".*?")/g, '<span class="text-code-string">$1</span>')
                        .replace(/(\/\/.*$)/g, '<span class="text-muted-foreground">$1</span>')
                    }}
                  />
                </span>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </section>
  );
}
