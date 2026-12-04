import Link from "next/link";
import { getCuratedCoverPhoto } from "@/lib/cafe-photos";
import { safeUrl } from "@/lib/site";

const FEATURED_PHOTOGRAPHED_CAFES = [
  {
    slug: "ruined-project-tagaytay",
    name: "Ruined Project",
    city: "Tagaytay",
    tag: "Crosswinds Pine Terrace",
    photoAlt: "Ruined Project? open-air garden seating among pine trees in Tagaytay",
  },
  {
    slug: "bag-of-beans",
    name: "Bag of Beans",
    city: "Tagaytay",
    tag: "Taal Ridge Terrace",
    photoAlt: "Bag of Beans terrace overlooking Taal Volcano in Tagaytay",
  },
  {
    slug: "tsokolateria",
    name: "Tsokolateria",
    city: "Tagaytay",
    tag: "Artisanal Tablea & Coffee",
    photoAlt: "Tsokolateria artisanal batirol tablea and coffee cups in Tagaytay",
  },
  {
    slug: "caffeena-bacoor",
    name: "Caffeena",
    city: "Bacoor",
    tag: "NOMO Specialty Bar",
    photoAlt: "Caffeena specialty coffee storefront at NOMO in Bacoor",
  },
];

export function CuratedGalleryTicker() {
  return (
    <section className="border-b border-line bg-paper py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-espresso tracking-tight">
              Featured verified cafés.
            </h2>
            <p className="mt-1 text-sm text-muted">
              Venues with official owner or openly licensed photography on file.
            </p>
          </div>
          <Link
            href="/explore"
            className="shrink-0 text-xs sm:text-sm font-semibold text-espresso hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            Explore map →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_PHOTOGRAPHED_CAFES.map((item) => {
            const photo = getCuratedCoverPhoto(item.slug);
            if (!photo) return null;
            const sourceHref = safeUrl(photo.sourceUrl);
            return (
              <article
                key={item.slug}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:border-accent hover:shadow-sm"
              >
                <Link
                  href={`/cafe/${item.slug}`}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-sub">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={item.photoAlt}
                      className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute top-2 left-2 rounded-full bg-ink/75 px-2.5 py-0.5 text-[11px] font-medium text-paper backdrop-blur-xs">
                      {item.tag}
                    </div>
                  </div>
                  <div className="p-3.5 pb-2.5">
                    <h3 className="font-display text-base font-semibold text-espresso group-hover:text-ink transition-colors truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-muted mt-0.5">{item.city}, Cavite</p>
                  </div>
                </Link>
                <p className="mt-auto border-t border-line/60 px-3.5 py-2 text-xs text-muted leading-snug">
                  Photo:{" "}
                  {sourceHref ? (
                    <a
                      href={sourceHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-line hover:text-espresso transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                    >
                      {photo.credit}
                    </a>
                  ) : (
                    photo.credit
                  )}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
