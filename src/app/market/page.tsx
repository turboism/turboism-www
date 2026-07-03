import { PluginCard } from "@/components/plugin-card";
import { plugins } from "@/data/plugins";

export default function MarketPage() {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Plugin Market</h1>
        <p className="mt-3 text-muted-foreground">
          Static placeholder for future plugin listings.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {plugins.map((plugin) => (
          <PluginCard key={plugin.id} plugin={plugin} />
        ))}
      </div>
    </section>
  );
}
