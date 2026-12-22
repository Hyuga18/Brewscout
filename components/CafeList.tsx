"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { factLabel } from "@/lib/facts";
import { type Filters, filtersToHref, headline, listCafes, NO_FILTERS, parseFilters } from "@/lib/filters";
import { formatDistance, type LatLng } from "@/lib/geo";
import { useScoutlist } from "@/lib/scoutlist";
import { CafeRow } from "./CafeRow";
import { useShell } from "./Shell";

/** Writes filters to the address bar without a trip to the server. */
function setFilters(change: Partial<Filters>) {
  const current = parseFilters(new URLSearchParams(window.location.search));
  window.history.replaceState(null, "", filtersToHref({ ...current, ...change }));
}

/** The list for the filters in the address bar. */
export function CafeListFromUrl() {
  const params = useSearchParams();
  return <CafeList filters={useMemo(() => parseFilters(params), [params])} />;
}

export function CafeList({ filters }: { filters: Filters }) {
  const { cafes, now, showOnMap, setHomeHref, setOpened } = useShell();
  const { savedSet } = useScoutlist();
  const [location, setLocation] = useState<LatLng | null>(null);
  const [locationFailed, setLocationFailed] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const listRef = useRef<HTMLUListElement>(null);

  const from = filters.nearMe ? location : null;
  const rows = listCafes(cafes, filters, now, savedSet, from);
  const openCount = rows.filter((row) => row.open).length;

  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { city } of cafes) if (city) counts.set(city, (counts.get(city) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
  }, [cafes]);

  // The camera moves when the set of cafés changes, not when one opens or closes and the list reorders.
  const slugs = rows.map((row) => row.cafe.slug);
  const shown = [...slugs].sort().join();
  const moveMap = useEffectEvent(() => showOnMap({ slugs, current: null, from }));
  useEffect(() => moveMap(), [shown, from]);

  useEffect(() => {
    setHomeHref(filtersToHref(filters));
    const search = searchRef.current;
    if (search && search !== document.activeElement) search.value = filters.query;
  }, [filters, setHomeHref]);

  useEffect(() => () => clearTimeout(searchTimerRef.current), []);

  // Coming back from a café page: put the visitor on the row they left from.
  useEffect(() => {
    const slug = setOpened(null);
    const row = slug && listRef.current?.querySelector<HTMLElement>(`[data-cafe="${slug}"]`);
    if (!row) return;
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: "center" });
  }, [setOpened]);

  useEffect(() => {
    if (!filters.nearMe || location) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setLocation({ lat: coords.latitude, lng: coords.longitude }),
      () => setLocationFailed(true),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }, [filters.nearMe, location]);

  const toggleTag = (tag: string) =>
    setFilters({
      tags: filters.tags.includes(tag) ? filters.tags.filter((t) => t !== tag) : [...filters.tags, tag],
    });
  const chips: [label: string, pressed: boolean, toggle: () => void][] = [
    ["Open now", filters.openNow, () => setFilters({ openNow: !filters.openNow })],
    ["Work", filters.work, () => setFilters({ work: !filters.work })],
    ["Open late", filters.late, () => setFilters({ late: !filters.late })],
    ["View", filters.tags.includes("with-view"), () => toggleTag("with-view")],
    [
      `Latte ₱${filters.maxPrice ?? 120} or less`,
      filters.maxPrice != null,
      () => setFilters({ maxPrice: filters.maxPrice ? null : 120 }),
    ],
    [
      "Near me",
      filters.nearMe,
      () => {
        setLocationFailed(false);
        setFilters({ nearMe: !filters.nearMe });
      },
    ],
    ["Saved", filters.savedOnly, () => setFilters({ savedOnly: !filters.savedOnly })],
    // Older links can ask for any tag, so show those too and let people turn them off.
    ...filters.tags
      .filter((tag) => tag !== "with-view")
      .map((tag): [string, boolean, () => void] => [factLabel(tag), true, () => toggleTag(tag)]),
  ];

  return (
    <>
      <a
        href="#cafes"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-5 focus:rounded-md focus:bg-ink focus:px-4 focus:py-3 focus:text-white"
      >
        Skip to the cafés
      </a>
      <header className="flex items-center justify-between px-4 pt-3.5 desk:px-6">
        <Link href="/" className="flex min-h-11 items-center font-num text-3xl leading-none font-extrabold text-cherry">
          Brewscout
        </Link>
        <Link href="/about" className="flex min-h-11 items-center font-semibold">
          About
        </Link>
      </header>
      <h1 aria-live="polite" className="title mx-4 mt-2 mb-3 desk:mx-6 desk:mt-3.5 desk:mb-4.5">
        {headline(filters, rows.length, openCount)}
      </h1>
      <div
        role="group"
        aria-label="Show only"
        className="flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] desk:flex-wrap desk:overflow-visible desk:px-6"
      >
        {chips.map(([label, pressed, toggle]) => (
          <button key={label} type="button" aria-pressed={pressed} onClick={toggle} className="chip">
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2 px-4 pt-2.5 pb-3.5 desk:px-6">
        <input
          ref={searchRef}
          type="search"
          aria-label="Search cafés"
          placeholder="Search by name"
          defaultValue={filters.query}
          onChange={(event) => {
            const query = event.target.value;
            clearTimeout(searchTimerRef.current);
            searchTimerRef.current = setTimeout(() => setFilters({ query }), 200);
          }}
          className="h-11 min-w-0 rounded-md bg-wash px-3.5 placeholder:text-soft"
        />
        <select
          aria-label="Area"
          value={filters.city ?? ""}
          onChange={(event) => setFilters({ city: event.target.value || null })}
          className="h-11 max-w-[190px] rounded-md bg-wash px-3.5"
        >
          <option value="">All of Cavite</option>
          {filters.city && !cities.some(([city]) => city === filters.city) && (
            <option value={filters.city}>{filters.city.replaceAll(",", ", ")}</option>
          )}
          {cities.map(([city, count]) => (
            <option key={city} value={city}>
              {city} ({count})
            </option>
          ))}
        </select>
      </div>
      {filters.nearMe && !location && (
        <p role="status" className="px-4 pb-3 text-[15px] text-soft desk:px-6">
          {locationFailed ? "We can't see your location, so this is sorted A to Z." : "Finding where you are…"}
        </p>
      )}
      <ul id="cafes" ref={listRef} tabIndex={-1} className="border-t border-line outline-none">
        {rows.map(({ cafe, distance }) => (
          <li key={cafe.id} className="border-b border-line">
            <CafeRow
              cafe={cafe}
              where={[cafe.city, distance != null && formatDistance(distance)].filter(Boolean).join(" · ")}
            />
          </li>
        ))}
      </ul>
      {rows.length === 0 && (
        <div className="px-4 py-8 desk:px-6">
          <p>
            {filters.savedOnly ? "Tap the bookmark beside a café to keep it here." : "Try dropping one choice."}
          </p>
          <button
            type="button"
            className="chip mt-3"
            onClick={() => {
              if (searchRef.current) searchRef.current.value = "";
              setFilters(NO_FILTERS);
            }}
          >
            Clear all
          </button>
        </div>
      )}
      <p className="px-4 py-4 text-[15px] text-soft desk:px-6">
        Prices are for a typical latte. Prices and hours come from the web, and each café shows when it was last
        checked.
      </p>
    </>
  );
}
