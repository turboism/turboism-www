import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/20 bg-white/20 backdrop-blur-sm pt-12 mb-8">
      <div className="container mx-auto px-6 max-w-7xl">
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-slate-500/80">
            <Link href="/" className="font-sans font-medium text-slate-600 hover:text-slate-900 transition-colors">
               Turboism
            </Link>
            <span className="text-slate-300">|</span>
            <span className="font-light">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
