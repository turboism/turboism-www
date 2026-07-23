import { siteConfig } from "@/data/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface-footer py-8">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-mono font-semibold text-foreground">Turboism</span>
            <span className="h-1 w-1 rounded-full bg-primary" />
            <span>© {new Date().getFullYear()} Preview build.</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <a href={siteConfig.links.docs} className="transition-colors hover:text-foreground">
              Docs
            </a>
            <a href={siteConfig.links.plugins} className="transition-colors hover:text-foreground">
              Plugins
            </a>
            <a href={siteConfig.links.learn} className="transition-colors hover:text-foreground">
              Learn
            </a>
            <a href={siteConfig.links.chat} className="transition-colors hover:text-foreground">
              Chat
            </a>
            <a href={siteConfig.links.github} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
              GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
