import Link from "next/link";
import { HeroPreviewMap } from "@/components/HeroPreviewMap";
import type { CafeSummary } from "@/lib/cafes";
import { formatPrice } from "@/lib/format";
import type { LandingStats, QuickJumpFilter } from "@/lib/landing-data";

type Props = {
  cafes: CafeSummary[];
  stats: LandingStats;
  quickJumps: QuickJumpFilter[];
};

export function GazetteerHero({ cafes, stats, quickJumps }: Props) {
  const hasLiveData = stats.totalCafes > 0;
  const latteBand = formatPrice(stats.minLatte, stats.maxLatte) ?? "Unpriced";

  return (
    <section
      aria-labelledby="gazetteer-hero-heading"
      className="relative border-b border-line-strong/80 bg-paper bg-coord-grid"
    >
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 sm:pt-12 sm:pb-14 lg:px-8 lg:pt-14 lg:pb-16">
        {/* Main Hero Spread: Editorial Lead + Live Price-Pin Map */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Masthead Copy, Primary CTA, Quick-Jump Filters */}
          <div className="min-w-0 lg:col-span-5 lg:pt-2">
            <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-line-strong pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              <span>Cavite Province</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">14.28° N, 120.87° E</span>
              {hasLiveData && stats.openNowCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-open">
                    <span className="size-1.5 rounded-full bg-open" aria-hidden="true" />
                    <span className="tabular-nums">{stats.openNowCount} open now</span>
                  </span>
                </>
              )}
            </div>

            <h1
              id="gazetteer-hero-heading"
              className="mt-5 font-display text-4xl font-semibold tracking-tight text-espresso sm:text-5xl lg:text-[3.15rem] lg:leading-[1.06]"
            >
              Cavite&apos;s independent cafés, mapped by door and peso.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-sub">
              A field directory from Cavite City to the Tagaytay ridge. Check real entrance
              coordinates, standard latte prices in Philippine pesos, and live Asia/Manila
              operating hours before you head out.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/explore"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-paper shadow-xs transition-[background-color,transform] duration-150 hover:bg-ink active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Open Explorer Map</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href="#guides"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-5 py-2.5 text-sm font-medium text-espresso transition-colors hover:border-espresso hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Field Guides</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>

            {/* 5 Live Quick-Jump Filter Links */}
            <div className="mt-8 border-t border-line pt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                Quick jumps into Explorer
              </p>
              <nav aria-label="Quick map filter jumps" className="mt-3 flex flex-wrap gap-2">
                {quickJumps.map((jump) => {
                  const isOpenNow = jump.href.includes("open=1");
                  return (
                    <Link
                      key={jump.href}
                      href={jump.href}
                      className="group inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-2 rounded-lg border border-line-strong/80 bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-espresso hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {isOpenNow && hasLiveData && jump.count > 0 && (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-open"
                          aria-hidden="true"
                        />
                      )}
                      <span className="group-hover:text-espresso">{jump.label}</span>
                      {hasLiveData && (
                        <span className="rounded bg-surface-sub px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted tabular-nums group-hover:text-espresso">
                          {jump.count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Right Column: Framed Live Interactive Price-Pin Map */}
          <div className="min-w-0 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-sm">
              {/* Cartographic Plate Header Strip */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-line bg-surface-sub/80 px-4 py-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso">
                  Live Price-Pin Map · Tap pin for café dossier
                </span>
                <div
                  role="group"
                  className="flex items-center gap-3 font-mono text-[11px] text-muted"
                  aria-label="Map pin legend"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-open" aria-hidden="true" />
                    <span>Open</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-muted/45" aria-hidden="true" />
                    <span>Closed</span>
                  </span>
                  <span className="hidden sm:inline font-medium text-ink-sub">₱ Min latte</span>
                </div>
              </div>

              <HeroPreviewMap
                cafes={cafes}
                className="h-[340px] w-full sm:h-[430px] lg:h-[470px]"
              />
            </div>
          </div>
        </div>

        {/* Integrated Live Directory Ledger */}
        <div
          role="group"
          aria-label="Live Cavite directory telemetry"
          className="mt-8 overflow-hidden rounded-xl border border-line-strong bg-surface sm:mt-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-sub/70 px-4 py-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso">
              Live Directory Ledger
            </span>
            <span className="font-mono text-[11px] text-muted">
              {hasLiveData ? "Evaluated in Asia/Manila time" : "Offline preview"}
            </span>
          </div>

          {hasLiveData ? (
            <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
              <div className="min-w-0 bg-surface px-4 py-4 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Independent cafés
                </dt>
                <dd className="mt-1.5 font-display text-2xl font-semibold text-espresso tabular-nums sm:text-3xl">
                  {stats.totalCafes}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">Verified Cavite stops</dd>
              </div>

              <div className="min-w-0 bg-surface px-4 py-4 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Cavite cities
                </dt>
                <dd className="mt-1.5 font-display text-2xl font-semibold text-espresso tabular-nums sm:text-3xl">
                  {stats.cityCount}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">Coastal to Taal ridge</dd>
              </div>

              <div className="min-w-0 bg-surface px-4 py-4 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Latte range
                </dt>
                <dd className="mt-1.5 font-display text-2xl font-semibold text-espresso tabular-nums sm:text-3xl">
                  {latteBand}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">Standard espresso latte</dd>
              </div>

              <div className="min-w-0 bg-surface px-4 py-4 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Open right now
                </dt>
                <dd className="mt-1.5 flex items-baseline gap-2 font-display text-2xl font-semibold text-open tabular-nums sm:text-3xl">
                  <span
                    className="mb-1 inline-block size-2.5 shrink-0 rounded-full bg-open"
                    aria-hidden="true"
                  />
                  <span>{stats.openNowCount}</span>
                </dd>
                <dd className="mt-0.5 text-xs text-muted">
                  {stats.openLateCount > 0
                    ? `${stats.openLateCount} tagged open late`
                    : "Checked against Manila clock"}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-display text-base font-semibold text-espresso">
                  Live café telemetry is currently unavailable
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Directory counts, latte peso ranges, and open-now tallies appear once database
                  credentials are connected. Curated routes and verified plates remain browsable
                  below.
                </p>
              </div>
              <Link
                href="/explore"
                className="inline-flex min-h-[44px] sm:min-h-[36px] shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-sub px-4 py-1.5 text-xs font-semibold text-espresso transition-colors hover:border-espresso"
              >
                Open Explorer →
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
