import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { ElevationBand, TownSummary } from "@/lib/landing-data";

type Props = {
  elevationBands: ElevationBand[];
  hasLiveData: boolean;
};

function TownRow({ town, hasLiveData }: { town: TownSummary; hasLiveData: boolean }) {
  const priceText = formatPrice(town.minPrice, town.maxPrice) ?? "—";

  return (
    <li>
      <Link
        href={town.href}
        className="group grid min-h-[58px] grid-cols-1 gap-2 px-4 py-3.5 transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:grid-cols-[minmax(0,1.4fr)_auto_auto_auto] sm:items-center sm:gap-4 sm:px-5"
      >
        {/* Town Name & Centroid Coordinates */}
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <span className="font-display text-lg font-semibold text-espresso transition-colors group-hover:text-accent">
              {town.city}
            </span>
            <span
              className="font-mono text-xs text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-espresso sm:hidden"
              aria-hidden="true"
            >
              →
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-muted tabular-nums">
            {town.centerCoords || "Coordinates pending"}
          </p>
        </div>

        {/* Mobile inline meta strip / Desktop aligned columns */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums sm:contents">
          {/* Latte Price Range */}
          <div className="sm:w-28 sm:text-right">
            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-muted sm:hidden">
              Latte
            </span>
            <span className="font-mono text-xs font-medium text-ink-sub">{priceText}</span>
          </div>

          {/* Open Now Status */}
          <div className="sm:w-24 sm:text-right">
            {hasLiveData ? (
              town.openNow > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-open-bg px-2.5 py-0.5 font-mono text-[11px] font-semibold text-open">
                  <span className="size-1.5 rounded-full bg-open" aria-hidden="true" />
                  <span>{town.openNow} open</span>
                </span>
              ) : (
                <span className="font-mono text-[11px] text-muted">0 open</span>
              )
            ) : (
              <span className="font-mono text-[11px] text-muted">—</span>
            )}
          </div>

          {/* Total Cafés + Arrow */}
          <div className="ml-auto flex items-center justify-end gap-2 sm:ml-0 sm:w-24">
            <span className="font-mono text-xs font-semibold text-espresso">
              {hasLiveData ? `${town.count} ${town.count === 1 ? "café" : "cafés"}` : "Explore"}
            </span>
            <span
              className="hidden text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-espresso sm:inline"
              aria-hidden="true"
            >
              →
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}

export function TownIndexSection({ elevationBands, hasLiveData }: Props) {
  const totalTowns = elevationBands.reduce((sum, band) => sum + band.towns.length, 0);

  return (
    <section
      aria-labelledby="town-index-heading"
      className="border-b border-line bg-paper py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Topographic Elevation Strip */}
        <div className="flex flex-col justify-between gap-6 border-b border-line-strong pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              Section 01 · Coast-to-Ridge Gazetteer
            </p>
            <h2
              id="town-index-heading"
              className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso sm:text-4xl"
            >
              {totalTowns} Cavite towns, indexed by elevation.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-sub sm:text-base">
              Cavite rises over 600 meters from Manila Bay to the Taal caldera rim. Pick any town
              below to jump straight to its verified cafés on the Explorer map.
            </p>
          </div>

          {/* Compact Elevation Profile Key */}
          <div
            aria-hidden="true"
            className="hidden shrink-0 rounded-xl border border-line bg-surface bg-contour-pattern px-4 py-3 lg:block"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              Elevation Transect
            </p>
            <div className="mt-2 flex items-end gap-4 font-mono text-[11px] tabular-nums">
              <div className="flex flex-col items-start">
                <span className="h-1.5 w-12 rounded-xs bg-accent/35" />
                <span className="mt-1.5 text-ink-sub">5–15 m</span>
              </div>
              <div className="flex flex-col items-start">
                <span className="h-4 w-12 rounded-xs bg-accent/65" />
                <span className="mt-1.5 text-ink-sub">35–105 m</span>
              </div>
              <div className="flex flex-col items-start">
                <span className="h-8 w-12 rounded-xs bg-espresso" />
                <span className="mt-1.5 font-semibold text-espresso">300–640 m</span>
              </div>
            </div>
          </div>
        </div>

        {/* Three Geographic Elevation Bands */}
        <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">
          {elevationBands.map((band) => (
            <div key={band.id} className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8">
              {/* Band Margin / Editorial Description */}
              <div className="min-w-0 border-t-2 border-espresso/80 pt-4 lg:col-span-4">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
                  <span className="font-semibold text-espresso">{band.code}</span>
                  <span className="text-line-strong" aria-hidden="true">
                    ·
                  </span>
                  <span className="rounded bg-surface-sub px-2 py-0.5 font-medium text-accent tabular-nums">
                    {band.elevationLabel}
                  </span>
                </div>

                <h3 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-espresso">
                  {band.label}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-ink-sub">{band.summary}</p>

                {hasLiveData && (
                  <p className="mt-3 font-mono text-xs font-medium text-muted tabular-nums">
                    {band.totalCafes} {band.totalCafes === 1 ? "café" : "cafés"} across{" "}
                    {band.towns.length} {band.towns.length === 1 ? "town" : "towns"}
                  </p>
                )}
              </div>

              {/* Band Town Directory Ledger */}
              <div className="min-w-0 lg:col-span-8">
                <div className="overflow-hidden rounded-xl border border-line-strong/80 bg-surface">
                  {/* Column Labels (Desktop) */}
                  <div
                    aria-hidden="true"
                    className="hidden border-b border-line bg-surface-sub/80 px-5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted sm:grid sm:grid-cols-[minmax(0,1.4fr)_auto_auto_auto] sm:gap-4"
                  >
                    <span>Town &amp; Centroid</span>
                    <span className="w-28 text-right">Latte Band</span>
                    <span className="w-24 text-right">Status</span>
                    <span className="w-24 text-right">Directory</span>
                  </div>

                  <ul className="divide-y divide-line">
                    {band.towns.map((town) => (
                      <TownRow key={town.city} town={town} hasLiveData={hasLiveData} />
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
