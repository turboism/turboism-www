"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { siteConfig } from "@/data/site";

const networkItems = [
  { title: "Product", href: "https://www.turboism.dev", key: "product" },
  { title: "Docs", href: siteConfig.links.docs, key: "docs" },
  { title: "Plugins", href: siteConfig.links.plugins, key: "plugins" },
  { title: "Learn", href: siteConfig.links.learn, key: "learn" },
  { title: "Chat", href: siteConfig.links.chat, key: "chat" },
  { title: "GitHub", href: siteConfig.links.github, key: "github" },
] as const;

function NetworkLinks({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav
      aria-label="Turboism network"
      className={mobile ? "grid grid-cols-3 gap-1 border-t border-border-soft px-3 py-3 md:hidden" : "hidden min-w-0 items-center gap-1 md:flex"}
    >
      {networkItems.map((item) => (
        <a
          className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
            item.key === "product"
              ? "bg-primary/10 text-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
          href={item.href}
          key={item.key}
          rel={item.key === "github" ? "noreferrer" : undefined}
          target={item.key === "github" ? "_blank" : undefined}
        >
          {item.title}
        </a>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border-soft bg-surface-glass-strong/95 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[4.25rem] w-full max-w-[1240px] items-center gap-4 px-4">
        <Link href="/" className="mr-auto flex shrink-0 items-center gap-2 font-mono text-sm font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-md border border-primary/50 text-primary shadow-glow-blue-header">T</span>
          <span>Turboism <em className="font-normal not-italic text-primary">Product</em></span>
        </Link>
        <NetworkLinks />
        <button
          aria-expanded={open}
          aria-label="Toggle navigation"
          className="grid size-8 place-items-center rounded-md border border-border-soft text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground md:hidden"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>
      {open && <NetworkLinks mobile />}
    </header>
  );
}
