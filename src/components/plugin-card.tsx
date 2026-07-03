import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TurboismPlugin } from "@/data/plugins";

interface PluginCardProps {
  plugin: TurboismPlugin;
}

const statusColor: Record<TurboismPlugin["status"], string> = {
  planned: "bg-muted text-muted-foreground",
  experimental: "bg-destructive/10 text-destructive",
  preview: "bg-yellow-100 text-yellow-800",
  stable: "bg-green-100 text-green-800",
  deprecated: "bg-gray-200 text-gray-600",
};

export function PluginCard({ plugin }: PluginCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg">{plugin.name}</CardTitle>
          <Badge variant="outline" className={statusColor[plugin.status]}>
            {plugin.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <p className="mb-4 flex-1 text-sm text-muted-foreground">
          {plugin.description}
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          {plugin.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>by {plugin.author}</span>
          <div className="flex gap-2">
            {plugin.documentation && (
              <Button size="sm" variant="ghost" render={<a href={plugin.documentation} />}>
                Docs
              </Button>
            )}
            {plugin.repository && (
              <Button size="sm" variant="ghost" render={<a
                    href={plugin.repository}
                    target="_blank"
                    rel="noopener noreferrer"
                  />}>
                Repo
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
