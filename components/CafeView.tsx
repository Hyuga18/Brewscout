"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import type { CafeDetail } from "@/lib/cafes";
import { goodFor, notKnown } from "@/lib/facts";
import { cafeStatus, formatDate, hoursLines, normalize } from "@/lib/format";
import { latteFrom } from "@/lib/filters";
import { distanceMeters, formatDistance } from "@/lib/geo";
import { safeUrl } from "@/lib/site";
import { CafeRow } from "./CafeRow";
import { SaveButton } from "./SaveButton";
import { useShell } from "./Shell";

const external = { target: "_blank", rel: "noopener noreferrer" };

export function CafeView({ cafe }: { cafe: CafeDetail }) {
  const { cafes, now, showOnMap, homeHref, setOpened } = useShell();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { open, text } = cafeStatus(cafe, now);
  const price = latteFrom(cafe);

  const nearby = useMemo(
    () =>
      cafes
        .filter((other) => other.slug !== cafe.slug)
        .map((other) => ({ cafe: other, distance: distanceMeters(cafe, other) }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3),
    [cafes, cafe],
  );

  useEffect(() => {
    showOnMap({ slugs: [cafe.slug, ...nearby.map((n) => n.cafe.slug)], current: cafe.slug, from: null });
  }, [cafe.slug, nearby, showOnMap]);

  // Opened from a row: move focus to the new page. On a direct visit, leave it where the browser put it.
  useEffect(() => {
    if (setOpened(cafe.slug) === cafe.slug) headingRef.current?.focus({ preventScroll: true });
  }, [cafe.slug, setOpened]);

  const city = cafe.city ?? "Cavite";
  const where = !cafe.address
    ? [cafe.city, "Cavite"].filter(Boolean).join(", ")
    : normalize(cafe.address).includes(normalize(city))
      ? cafe.address
      : `${cafe.address}, ${city}`;
  const unknown = notKnown(cafe.tags).join(", ");
  const pages = [
    ["Facebook", safeUrl(cafe.fbUrl)],
    ["Instagram", safeUrl(cafe.igUrl)],
    ["Website", safeUrl(cafe.website)],
  ].filter((page): page is [string, string] => page[1] != null);

  return (
    <article>
      <div className={`px-4 pt-3.5 pb-6.5 text-white desk:px-6 ${open ? "bg-cherry" : "bg-ink"}`}>
        <Link href={homeHref} className="inline-flex min-h-11 items-center font-semibold focus-visible:outline-white">
          ← All cafés
        </Link>
        <h1 ref={headingRef} tabIndex={-1} className="title mt-2.5 mb-1 focus:outline-0">
          {cafe.name}
        </h1>
        <p className="text-[17px]">{text}</p>
        {price == null ? (
          <p className="mt-6 text-[17px]">Latte price not known yet</p>
        ) : (
          <>
            <p className="mt-6.5 mb-2.5 font-num text-[clamp(92px,26vw,124px)] leading-[0.82] font-extrabold tracking-[-0.03em] whitespace-nowrap">
              ₱{price}
              {cafe.priceMax != null && cafe.priceMax > price && <span className="text-[0.5em]">–{cafe.priceMax}</span>}
            </p>
            <p className="text-[17px]">Typical latte</p>
          </>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2 p-4 desk:px-6">
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${cafe.lat},${cafe.lng}`}
          {...external}
          aria-label="Directions in Google Maps (opens in a new tab)"
          className={`grid min-h-13 place-items-center rounded-md font-bold text-white ${open ? "bg-ink" : "bg-cherry"}`}
        >
          Directions
        </a>
        <SaveButton id={cafe.id} name={cafe.name} large />
      </div>

      {cafe.photos.length > 0 && (
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-4 desk:px-6">
          {cafe.photos.map((photo, i) => (
            <figure key={photo.url} className={`shrink-0 snap-center ${cafe.photos.length > 1 ? "w-[88%]" : "w-full"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`${cafe.name}, photo ${i + 1} of ${cafe.photos.length}`}
                loading={i === 0 ? "eager" : "lazy"}
                className="aspect-3/2 w-full rounded-md object-cover"
              />
              <figcaption className="pt-1.5 text-sm text-soft">
                Photo:{" "}
                {safeUrl(photo.sourceUrl) ? (
                  <a href={safeUrl(photo.sourceUrl)!} {...external} className="underline">
                    {photo.credit}
                  </a>
                ) : (
                  photo.credit
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <dl className="px-4 desk:px-6">
        <Fact label="Good for">{goodFor(cafe.tags).join(", ") || "Not known yet"}</Fact>
        <Fact label="Hours">
          {hoursLines(cafe).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
          {!cafe.is24h && cafe.hours.length === 0 && "Not known yet"}
        </Fact>
        <Fact label="Where">{where}</Fact>
        {unknown && (
          <Fact label="Not known yet">
            <span className="font-normal">{unknown[0].toUpperCase() + unknown.slice(1)}</span>
          </Fact>
        )}
      </dl>

      <div className="mx-4 mt-2 rounded-md bg-wash px-4 py-3.5 text-[15px] desk:mx-6">
        <p>
          These details came from the web, last checked {formatDate(cafe.updatedAt)}. We haven&apos;t visited yet, so
          message the café before a long drive.
        </p>
        {pages.length > 0 && (
          <p className="flex gap-5">
            {pages.map(([label, href]) => (
              <a
                key={label}
                href={href}
                {...external}
                aria-label={`${label} (opens in a new tab)`}
                className="inline-flex min-h-11 items-center font-semibold underline"
              >
                {label}
              </a>
            ))}
          </p>
        )}
      </div>

      {nearby.length > 0 && (
        <>
          <h2 className="mx-4 mt-7.5 mb-3 font-num text-[28px] leading-none font-extrabold desk:mx-6">Close by</h2>
          <ul className="mb-8 border-t border-line">
            {nearby.map((near) => (
              <li key={near.cafe.id} className="border-b border-line">
                <CafeRow cafe={near.cafe} where={`${formatDistance(near.distance)} away`} />
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-t border-line py-3">
      <dt className="text-soft">{label}</dt>
      <dd className="min-w-0 font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}
