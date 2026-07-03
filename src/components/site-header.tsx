"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { siteConfig } from "@/data/site";

export const navItems = [
  { title: "Docs", href: "/docs" },
  { title: "Download", href: "/download" },
  { title: "Roadmap", href: "/roadmap" },
  { title: "Market", href: "/market" },
];

export function SiteHeader() {
  return (
    <>
      <header className="fixed top-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 rounded-2xl border border-border-soft bg-surface-glass-strong px-4 backdrop-blur-xl shadow-glow-blue-header">
        <div className="container mx-auto flex h-12 items-center">
          <Link href="/" className="mr-6 flex items-center gap-2 font-semibold font-mono tracking-tight">
            <span className="text-lg text-foreground">Turboism</span>
            <span className="hidden sm:inline-block h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--color-primary)]" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.title}
              </Link>
            ))}
          </nav>

          <div className="flex flex-1 items-center justify-end gap-2">
            <Button variant="ghost" size="sm" className="hidden md:flex text-muted-foreground hover:text-foreground hover:bg-secondary" render={<a
                href={siteConfig.links.github}
                target="_blank"
                rel="noopener noreferrer"
              />}>
                GitHub
              </Button>

            <Sheet>
              <SheetTrigger render={
                <Button variant="ghost" size="icon" className="md:hidden hover:bg-secondary">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              } />
              <SheetContent side="right" className="w-72 border-border-soft bg-surface-glass-solid">
                <nav className="grid gap-4 py-6">
                  {navItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="text-lg font-medium text-muted-foreground hover:text-foreground"
                    >
                      {item.title}
                    </Link>
                  ))}
                  <a
                    href={siteConfig.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-lg font-medium text-muted-foreground hover:text-foreground"
                  >
                    GitHub
                  </a>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <div className="h-20" />
    </>
  );
}
