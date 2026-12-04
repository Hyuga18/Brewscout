import Link from "next/link";
import { FIELD_METHOD_SPECS, type FeaturedVerifiedCafe } from "@/lib/landing-data";

type Props = {
  featuredCafes: FeaturedVerifiedCafe[];
};

export function MethodAndPlatesSection({ featuredCafes }: Props) {
  return (
    <section
      aria-labelledby="method-plates-heading"
      className="border-b border-line bg-paper py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl border-b border-line-strong pb-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
            Section 03 · Field Method &amp; Verified Plates
          </p>
          <h2
            id="method-plates-heading"
            className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso sm:text-4xl"
          >
            How every café is logged and photographed.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-sub sm:text-base">
            Every entry follows four field standards instead of anonymous ratings, paired with
            directly attributed venue photography.
          </p>
        </div>

        {/* Asymmetric Split: Dense Typographic Spec Ledger + 4 Verified Photo Plates */}
        <div className="mt-8 grid grid-cols-1 items-start gap-10 sm:mt-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Dense Typographic Specification Sheet */}
          <div className="min-w-0 lg:col-span-5">
            <div className="flex items-center justify-between border-t-2 border-espresso pt-3 pb-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso">
                Field Standard Specification
              </p>
              <span className="font-mono text-[11px] text-muted tabular-nums">4 rules</span>
            </div>

            <ol className="divide-y divide-line border-t border-b border-line-strong">
              {FIELD_METHOD_SPECS.map((spec) => (
                <li
                  key={spec.index}
                  className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 py-4 sm:py-5"
                >
                  <span className="pt-0.5 font-mono text-xs font-semibold text-accent tabular-nums">
                    {spec.index}
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {spec.label}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-espresso">
                      {spec.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-sub">
                      {spec.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>Unverified fields stay explicitly marked rather than guessed.</span>
              <Link
                href="/about"
                className="inline-flex min-h-[44px] sm:min-h-[32px] items-center font-semibold text-espresso underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Read methodology →
              </Link>
            </div>
          </div>

          {/* Right: 4 Verified Photo Plates */}
          <div className="min-w-0 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-t-2 border-espresso/40 pt-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso">
                Verified Photo Plates
              </p>
              <p className="font-mono text-[11px] text-muted tabular-nums">
                {featuredCafes.length} attributed Cavite stops
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {featuredCafes.map((cafe, index) => {
                const plateNo = String(index + 1).padStart(2, "0");

                return (
                  <article
                    key={cafe.slug}
                    className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line-strong/80 bg-surface"
                  >
                    {/* Plate Image Link to Cafe Dossier */}
                    <Link
                      href={`/cafe/${cafe.slug}`}
                      className="group relative block aspect-[4/3] w-full overflow-hidden bg-surface-sub focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cafe.photoUrl}
                        alt={cafe.photoAlt}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <span className="absolute bottom-2.5 left-2.5 rounded bg-ink/85 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-paper tabular-nums">
                        Plate {plateNo}
                      </span>
                      {cafe.openNow !== null && (
                        <span
                          className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold shadow-2xs ${
                            cafe.openNow
                              ? "bg-open-bg text-open"
                              : "bg-paper/95 text-muted"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              cafe.openNow ? "bg-open" : "bg-muted/45"
                            }`}
                            aria-hidden="true"
                          />
                          <span>{cafe.openNow ? "Open" : "Closed"}</span>
                        </span>
                      )}
                    </Link>

                    {/* Plate Body & Separate Clickable Photo Source Attribution */}
                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                          {cafe.city} · {cafe.tag}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-espresso">
                          <Link
                            href={`/cafe/${cafe.slug}`}
                            className="inline-flex min-h-[44px] sm:min-h-[28px] items-center gap-1 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                          >
                            <span>{cafe.name}</span>
                            <span className="text-xs text-muted" aria-hidden="true">
                              →
                            </span>
                          </Link>
                        </h3>
                      </div>

                      <div className="space-y-2 border-t border-line/80 pt-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[11px] text-ink-sub tabular-nums">
                          <span className="font-semibold text-espresso">
                            {cafe.priceLabel ?? "See dossier"}
                          </span>
                          <span className="text-muted">{cafe.coords || cafe.city}</span>
                        </div>

                        <p className="text-[11px] leading-snug text-muted break-words">
                          <span>Photo: </span>
                          {cafe.photoSourceHref ? (
                            <a
                              href={cafe.photoSourceHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline decoration-line-strong underline-offset-2 transition-colors hover:text-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                            >
                              {cafe.photoCredit}
                            </a>
                          ) : (
                            <span>{cafe.photoCredit}</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
