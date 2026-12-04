import Link from "next/link";
import { FieldGuideIcon } from "@/components/FieldGuideIcon";
import { FIELD_GUIDES } from "@/lib/field-guides";
import { safeUrl } from "@/lib/site";

type Props = {
  totalCafes: number;
};

export function FieldGuidesSection({ totalCafes }: Props) {
  return (
    <section
      id="guides"
      aria-labelledby="field-guides-heading"
      className="scroll-mt-16 border-b border-line bg-surface-sub/60 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-5 border-b border-line-strong pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              Section 02 · Curated Field Guides
            </p>
            <h2
              id="field-guides-heading"
              className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso sm:text-4xl"
            >
              Four pre-filtered Cavite coffee routes.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-sub sm:text-base">
              Each field guide opens the Explorer filtered to a distinct regional circuit, from
              Taal ridge overlooks to Amadeo Liberica farms and late-hours study stops.
            </p>
          </div>

          <Link
            href="/explore"
            className="inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center gap-1.5 self-start rounded-full border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-espresso transition-colors hover:border-espresso hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:self-auto"
          >
            <span>
              {totalCafes > 0 ? `View all ${totalCafes} in Explorer` : "Open Explorer Map"}
            </span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* 2x2 Curated Route Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 md:grid-cols-2 lg:gap-8">
          {FIELD_GUIDES.map((guide, index) => {
            const sourceHref = safeUrl(guide.photoSourceUrl);
            const licenseHref = safeUrl(guide.photoLicense?.url);
            const routeNumber = String(index + 1).padStart(2, "0");

            return (
              <article
                key={guide.slug}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line-strong/80 bg-surface transition-colors hover:border-accent/80"
              >
                {/* Cover Plate + Full Untruncated Attribution */}
                <figure className="border-b border-line/80 bg-surface-sub/40">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-sub">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={guide.coverPhoto}
                      alt={guide.photoAlt}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                    <div className="absolute top-3 left-3 inline-flex max-w-[calc(100%-6.5rem)] items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1 text-xs font-medium text-paper shadow-xs backdrop-blur-xs">
                      <FieldGuideIcon
                        icon={guide.icon}
                        className="size-3.5 shrink-0 text-brass"
                      />
                      <span>{guide.badge}</span>
                    </div>
                    <div className="absolute top-3 right-3 rounded-full bg-paper/95 px-2.5 py-1 font-mono text-[11px] font-semibold text-espresso shadow-xs tabular-nums">
                      {guide.cafeSlugs.length} stops
                    </div>
                  </div>

                  <figcaption className="px-5 py-2.5 text-xs leading-relaxed text-muted break-words">
                    <span>Photo: </span>
                    {sourceHref ? (
                      <a
                        href={sourceHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-line-strong underline-offset-2 transition-colors hover:text-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                      >
                        {guide.photoCredit}
                      </a>
                    ) : (
                      <span>{guide.photoCredit}</span>
                    )}
                    {guide.photoLicense && (
                      <>
                        <span> · License: </span>
                        {licenseHref ? (
                          <a
                            href={licenseHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium underline decoration-line-strong underline-offset-2 transition-colors hover:text-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                          >
                            {guide.photoLicense.label}
                          </a>
                        ) : (
                          <span className="font-medium">{guide.photoLicense.label}</span>
                        )}
                      </>
                    )}
                  </figcaption>
                </figure>

                {/* Route Details & Direct Explorer Action */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted tabular-nums">
                      Route {routeNumber}
                      {guide.city ? ` · ${guide.city}` : " · Across Cavite"}
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-espresso">
                      <Link
                        href={`/explore?guide=${guide.slug}`}
                        className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                      >
                        {guide.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-sm font-medium text-accent">{guide.tagline}</p>
                    <p className="mt-3 text-sm leading-relaxed text-ink-sub">
                      {guide.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <span className="font-mono text-xs text-muted tabular-nums">
                      {guide.cafeSlugs.length} featured stops on map
                    </span>
                    <Link
                      href={`/explore?guide=${guide.slug}`}
                      className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span>Open route</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
