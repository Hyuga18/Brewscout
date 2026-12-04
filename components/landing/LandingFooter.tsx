import Link from "next/link";

const GITHUB_URL = "https://github.com/Hyuga18/Brewscout";

export function LandingFooter() {
  return (
    <footer className="bg-surface-sub/70 text-ink">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col justify-between gap-8 border-b border-line-strong/80 pb-8 md:flex-row md:items-start">
          {/* Colophon Identity */}
          <div className="max-w-md min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              Colophon · Cavite Coffee Gazetteer
            </p>
            <p className="mt-1.5 font-display text-xl font-semibold text-espresso">Brewscout</p>
            <p className="mt-2 text-xs leading-relaxed text-ink-sub">
              An independent spatial directory of specialty and homegrown cafés across Cavite,
              Philippines. Entrance coordinates, Philippine peso latte ranges, and Asia/Manila
              operating hours are maintained as an open field reference.
            </p>
          </div>

          {/* Direct Navigation Links */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium"
          >
            <Link
              href="/explore"
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center text-espresso transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              Explorer Map
            </Link>
            <a
              href="#guides"
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center text-espresso transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              Field Guides
            </a>
            <Link
              href="/about"
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center text-espresso transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              About
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1 text-espresso transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              <span>GitHub</span>
              <span aria-hidden="true" className="text-xs text-muted">
                ↗
              </span>
            </a>
          </nav>
        </div>

        {/* Verified-Photo Attribution Notice */}
        <div className="mt-6 flex flex-col justify-between gap-3 text-xs leading-relaxed text-muted sm:flex-row sm:items-center">
          <p className="max-w-2xl">
            Verified photography notice: All venue and field-guide images on Brewscout are official
            café-owned photos or openly licensed (CC0 / CC BY-SA 4.0) with direct source
            attribution linked alongside each plate.
          </p>
          <p className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-muted">
            Cavite, PH · OpenFreeMap
          </p>
        </div>
      </div>
    </footer>
  );
}
