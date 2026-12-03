"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CafeCard } from "./CafeCard";
import { CafeMap } from "./CafeMap";
import { FilterBar, type RegionOption } from "./FilterBar";
import { RegionPills } from "./MobileFilterSheet";
import {
  type Filters,
  createFilterPredicate,
  filtersToQuery,
  hasActiveFilters,
  parseFilters,
} from "./filters";
import type { CafeSummary, Tag } from "@/lib/cafes";
import { distanceMeters, type LatLng } from "@/lib/geo";
import { getFieldGuideBySlug } from "@/lib/field-guides";
import { useScoutlist } from "@/lib/scoutlist";

type Props = {
  cafes: CafeSummary[];
  tags: Tag[];
};

type SheetSnap = "peek" | "mid" | "full";

const CAVITE_REGIONS: RegionOption[] = [
  { label: "All Cavite", cities: [] },
  { label: "Tagaytay & Silang", cities: ["Tagaytay", "Silang", "Alfonso", "Amadeo", "Mendez"] },
  { label: "Dasmariñas", cities: ["Dasmariñas"] },
  { label: "Imus & Bacoor", cities: ["Imus", "Bacoor"] },
  { label: "Gen. Trias & Trece", cities: ["General Trias", "Trece Martires", "Tanza"] },
];

const SNAP_CLASSES: Record<SheetSnap, string> = {
  peek: "max-lg:h-[calc(150px+env(safe-area-inset-bottom))]",
  mid: "max-lg:h-[60dvh]",
  full: "max-lg:h-[90dvh]",
};

function getSnapHeights(viewportH: number): Record<SheetSnap, number> {
  const usable = Math.max(320, viewportH - 56);
  return {
    peek: 150,
    mid: Math.round(viewportH * 0.6),
    full: Math.min(usable, Math.round(viewportH * 0.9)),
  };
}

function rubberband(overshoot: number, dimension: number, constant = 0.45): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function projectVelocity(velocityPxPerSec: number, decelerationRate = 0.99): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export function Explorer({ cafes, tags }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  const [location, setLocation] = useState<LatLng | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("mid");
  const [dragHeightPx, setDragHeightPx] = useState<number | null>(null);

  const sheetRef = useRef<HTMLElement>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    moved: boolean;
    samples: { y: number; t: number }[];
  } | null>(null);
  const suppressClickRef = useRef(false);

  const { savedSet, count: savedCount } = useScoutlist();

  const mobileView: "map" | "list" = sheetSnap === "peek" ? "map" : "list";

  const setFilters = useCallback(
    (next: Filters) => {
      if (next.nearMe && !filters.nearMe) setLocationError(null);
      router.replace(`${pathname}${filtersToQuery(next)}`, { scroll: false });
    },
    [filters.nearMe, pathname, router],
  );

  const clearFilters = useCallback(() => {
    setFilters({
      ...filters,
      query: "",
      city: null,
      tags: [],
      maxPrice: null,
      openNow: false,
      savedOnly: false,
      guide: null,
    });
  }, [filters, setFilters]);

  const resetAllFiltersAndSort = useCallback(() => {
    setFilters({
      query: "",
      city: null,
      tags: [],
      maxPrice: null,
      openNow: false,
      nearMe: false,
      savedOnly: false,
      guide: null,
    });
  }, [setFilters]);

  // Request user geolocation on "near me" toggle
  useEffect(() => {
    if (!filters.nearMe || location) return;
    if (!("geolocation" in navigator)) {
      queueMicrotask(() => setLocationError("Browser location unavailable."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocationError("Location permission off; sorted A–Z."),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, [filters.nearMe, location]);

  const nearMeActive = filters.nearMe && location != null;
  const locating = filters.nearMe && !location && !locationError;

  const cities = useMemo(
    () => [...new Set(cafes.map((c) => c.city).filter((c): c is string => Boolean(c)))].sort(),
    [cafes],
  );
  const tagsBySlug = useMemo(() => new Map(tags.map((t) => [t.slug, t])), [tags]);

  // Ambient statistics
  const stats = useMemo(() => {
    const total = cafes.length;
    const openNow = cafes.filter((c) => c.openNow).length;
    const prices = cafes.map((c) => c.priceMin).filter((p): p is number => p != null && p > 0);
    const avgPrice = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null;
    return { total, openNow, avgPrice };
  }, [cafes]);

  // Filter with pre-compiled predicate
  const predicate = useMemo(
    () => createFilterPredicate(filters, savedSet, tagsBySlug),
    [filters, savedSet, tagsBySlug],
  );

  const visible = useMemo(() => {
    const rows = cafes
      .filter(predicate)
      .map((cafe) => ({ cafe, distance: location ? distanceMeters(location, cafe) : null }));
    return nearMeActive
      ? rows.sort((a, b) => a.distance! - b.distance!)
      : rows.sort((a, b) => a.cafe.name.localeCompare(b.cafe.name));
  }, [cafes, predicate, location, nearMeActive]);

  const visibleCafes = useMemo(() => visible.map((v) => v.cafe), [visible]);

  const selectFromMap = useCallback((id: string) => {
    setSelectedId(id || null);
  }, []);

  const handleCardSelect = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  }, []);

  const handleCardHover = useCallback((id: string | null) => {
    setHoveredId(id);
  }, []);

  // 1:1 Pointer Events drag tracking with momentum projection & rubber-banding
  const handleDragPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const sheetEl = sheetRef.current;
    if (!sheetEl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const startHeight = sheetEl.getBoundingClientRect().height;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startHeight,
      moved: false,
      samples: [{ y: e.clientY, t: performance.now() }],
    };
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const deltaY = drag.startY - e.clientY;
    if (!drag.moved && Math.abs(deltaY) < 8) return;
    drag.moved = true;

    const now = performance.now();
    drag.samples.push({ y: e.clientY, t: now });
    if (drag.samples.length > 5) drag.samples.shift();

    const snaps = getSnapHeights(window.innerHeight);
    const rawHeight = drag.startHeight + deltaY;
    let clampedHeight = rawHeight;
    if (rawHeight < snaps.peek) {
      clampedHeight = snaps.peek - rubberband(snaps.peek - rawHeight, 120);
    } else if (rawHeight > snaps.full) {
      clampedHeight = snaps.full + rubberband(rawHeight - snaps.full, 120);
    }
    setDragHeightPx(Math.round(clampedHeight));
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!drag.moved) {
      setDragHeightPx(null);
      return;
    }

    suppressClickRef.current = true;
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 250);

    const snaps = getSnapHeights(window.innerHeight);
    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    const dt = Math.max(16, last.t - first.t);
    // Upward drag = positive height velocity (px/sec)
    const velocity = ((first.y - last.y) / dt) * 1000;
    const currentH = drag.startHeight + (drag.startY - e.clientY);
    const projectedH = currentH + projectVelocity(velocity);

    const entries: [SheetSnap, number][] = [
      ["peek", snaps.peek],
      ["mid", snaps.mid],
      ["full", snaps.full],
    ];
    let bestSnap: SheetSnap = "mid";
    let bestDist = Number.POSITIVE_INFINITY;
    for (const [snap, h] of entries) {
      const dist = Math.abs(projectedH - h);
      if (dist < bestDist) {
        bestDist = dist;
        bestSnap = snap;
      }
    }
    setDragHeightPx(null);
    setSheetSnap(bestSnap);
  };

  const handleDragHandleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setSheetSnap((c) => (c === "peek" ? "mid" : c === "mid" ? "full" : "peek"));
  };

  const activeRegion = CAVITE_REGIONS.find(
    (r) => r.cities.length > 0 && r.cities.join(",") === filters.city,
  );
  const displayCity = activeRegion ? activeRegion.label : filters.city;

  const isPeeking = sheetSnap === "peek" && dragHeightPx === null;

  return (
    <div
      style={{ height: "calc(100dvh - 3.5rem)", maxHeight: "calc(100dvh - 3.5rem)" }}
      className="relative flex flex-1 flex-col min-h-0 lg:flex-row lg:overflow-hidden"
    >
      {/* Accessible Landmarks & Skip Link */}
      <h1 className="sr-only">Cavite Specialty Coffee Gazetteer</h1>
      <a
        href="#cafe-directory-feed"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-espresso focus:px-4 focus:py-2 text-xs font-semibold text-paper shadow-md"
      >
        Skip map to café list
      </a>

      {/* DOM ORDER 1: Directory Sidebar / Mobile Bottom Sheet */}
      <section
        id="cafe-directory-feed"
        ref={sheetRef}
        tabIndex={-1}
        aria-label="Café directory"
        style={
          dragHeightPx !== null
            ? { height: `${dragHeightPx}px`, maxHeight: "calc(100dvh - 3.5rem)" }
            : { maxHeight: "calc(100dvh - 3.5rem)" }
        }
        className={`fixed inset-x-0 bottom-0 z-20 flex flex-col min-h-0 rounded-t-3xl bg-paper shadow-[0_-12px_32px_rgba(31,22,16,0.12)] focus:outline-none lg:static lg:mt-0 lg:w-[468px] lg:h-full lg:flex-none lg:overflow-hidden lg:rounded-none lg:border-r lg:border-line lg:shadow-none ${
          dragHeightPx !== null
            ? "transition-none"
            : `transition-[height] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${SNAP_CLASSES[sheetSnap]}`
        }`}
      >
        <h2 className="sr-only">Curated Directory Results</h2>

        {/* Pinned Sheet Header & Filters */}
        <div className="shrink-0 px-4 pt-0.5">
          {/* Mobile Tactile Drag Handle — 44px touch target, 1:1 Pointer drag + click cycle */}
          <button
            type="button"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onClick={handleDragHandleClick}
            style={{ touchAction: "none" }}
            className="mx-auto -mb-1 flex h-11 w-full cursor-grab items-center justify-center active:cursor-grabbing lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full"
            aria-label="Toggle drawer height"
            aria-expanded={sheetSnap !== "peek"}
          >
            <div className="h-1.5 w-12 rounded-full bg-ink/25 active:bg-ink/45 transition-colors" />
          </button>

          {/* Desktop Editorial Field Stats */}
          <div className="hidden lg:flex items-center justify-between border-b border-line/60 pb-2.5 mb-3 text-[13px] text-muted font-medium">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center gap-1.5 text-ink">
                <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                <strong className="tabular-nums font-semibold">{stats.total}</strong> Cafés
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1.5 text-open">
                <span className="size-1.5 rounded-full bg-open" aria-hidden="true" />
                <strong className="tabular-nums font-semibold">{stats.openNow}</strong> Open now
              </span>
              {stats.avgPrice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Avg ₱{stats.avgPrice}</span>
                </>
              )}
            </div>
            <span className="text-[13px] text-muted-light font-medium">Cavite</span>
          </div>

          {/* Filter Bar (Collapsed behind Filters button on mobile, direct on desktop; hidden while peeking map on mobile) */}
          <div className={isPeeking ? "hidden lg:block" : "block"}>
            <FilterBar
              filters={filters}
              cities={cities}
              regions={CAVITE_REGIONS}
              tags={tags}
              locating={locating}
              savedCount={savedCount}
              resultCount={visible.length}
              onChange={setFilters}
              onResetAll={resetAllFiltersAndSort}
            />
          </div>

          {/* Desktop Cavite Micro-Region Pills (Mobile houses these inside the Filters sheet) */}
          <div className="mt-2 hidden lg:flex items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none]">
            <RegionPills
              regions={CAVITE_REGIONS}
              activeCity={filters.city}
              onSelectCity={(city) => setFilters({ ...filters, city })}
              variant="desktop"
            />
          </div>

          {/* Results Counter & Reset Action */}
          <div className="mt-2 flex items-center justify-between text-[13px] text-muted pb-1.5">
            <div aria-live="polite" aria-atomic="true" className="truncate pr-2">
              {locationError && filters.nearMe ? `${locationError} ` : ""}
              <strong className="font-semibold text-ink tabular-nums">{visible.length}</strong>{" "}
              {filters.savedOnly
                ? visible.length === 1
                  ? "saved café"
                  : "saved cafés"
                : visible.length === 1
                  ? "café"
                  : "cafés"}
              {filters.guide
                ? ` on ${getFieldGuideBySlug(filters.guide)?.title ?? "curated route"}`
                : displayCity
                  ? ` in ${displayCity}`
                  : " in Cavite"}
              {nearMeActive ? ", nearest first" : ""}
            </div>
            {hasActiveFilters(filters) && visible.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-[44px] lg:min-h-0 -my-3 lg:my-0 shrink-0 items-center px-1 font-medium text-espresso underline underline-offset-2 hover:text-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Feed Area (Decoupled from Header & Bottom Dock — zero overlap) */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-4 lg:pb-8 [scrollbar-width:thin] ${
            isPeeking ? "hidden lg:block" : "block"
          }`}
        >
          {visible.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {visible.map(({ cafe, distance }) => (
                <CafeCard
                  key={cafe.id}
                  cafe={cafe}
                  tagNames={tagsBySlug}
                  distance={distance}
                  selected={cafe.id === selectedId}
                  onSelect={() => handleCardSelect(cafe.id)}
                  onHover={handleCardHover}
                />
              ))}
            </ul>
          ) : filters.savedOnly && savedCount === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-accent/40 bg-accent/5 p-6 text-center text-sm">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/15 text-accent mb-3">
                <svg
                  aria-hidden="true"
                  className="size-6 fill-accent stroke-accent"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <h3 className="font-display font-semibold text-ink text-base">
                Your Scoutlist is empty
              </h3>
              <p className="mt-1 text-[13px] text-muted max-w-xs mx-auto leading-relaxed">
                Tap the bookmark ribbon on any café card or dossier to save your Cavite coffee
                stops.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-[13px] font-semibold text-paper shadow-2xs hover:bg-espresso/90 cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Browse all {cafes.length} cafés
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface/60 p-6 text-center text-sm text-muted">
              <p className="font-semibold text-ink">
                {filters.savedOnly
                  ? "No saved cafés match your current filters."
                  : "No cafés match your current filters."}
              </p>
              <p className="mt-1 text-[13px] text-muted">
                {filters.savedOnly
                  ? `You have ${savedCount} saved ${savedCount === 1 ? "café" : "cafés"}, but none match the selected criteria.`
                  : filters.query.trim()
                    ? `No cafés found matching "${filters.query.trim()}". Check spelling or reset filters.`
                    : "Try clearing specific tags or loosening your latte price filter."}
              </p>
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                {filters.savedOnly && savedCount > 0 && (
                  <button
                    type="button"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-[13px] font-semibold text-paper shadow-2xs hover:bg-espresso/90 cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    onClick={() =>
                      setFilters({
                        query: "",
                        city: null,
                        tags: [],
                        maxPrice: null,
                        openNow: false,
                        nearMe: filters.nearMe,
                        savedOnly: true,
                        guide: null,
                      })
                    }
                  >
                    Show all {savedCount} saved {savedCount === 1 ? "café" : "cafés"}
                  </button>
                )}
                {hasActiveFilters(filters) && (
                  <button
                    type="button"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-ink shadow-2xs hover:border-ink/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    onClick={clearFilters}
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Dedicated Mobile View Switcher Dock — never floats over or covers café cards */}
        <div className="translucent-bar shrink-0 border-t border-line bg-paper/95 backdrop-blur-md px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden">
          <div className="mx-auto grid max-w-xs grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1 shadow-2xs">
            <button
              type="button"
              aria-pressed={mobileView === "map"}
              onClick={() => setSheetSnap("peek")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                mobileView === "map" ? "bg-espresso text-paper shadow-2xs" : "text-muted hover:text-ink"
              }`}
            >
              <svg
                className="size-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                <line x1="8" y1="2" x2="8" y2="18" />
                <line x1="16" y1="6" x2="16" y2="22" />
              </svg>
              <span>Map</span>
            </button>
            <button
              type="button"
              aria-pressed={mobileView === "list"}
              onClick={() => setSheetSnap("mid")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                mobileView === "list"
                  ? "bg-espresso text-paper shadow-2xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <svg
                className="size-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              <span>
                List (<strong className="tabular-nums font-semibold">{visible.length}</strong>)
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* DOM ORDER 2: Interactive Vector Map (Desktop Right Column, Mobile Background) */}
      <div
        style={{ height: "calc(100dvh - 3.5rem)" }}
        className="absolute inset-0 z-0 lg:relative lg:flex lg:flex-col lg:h-full lg:flex-1 lg:min-w-0"
      >
        <CafeMap
          cafes={visibleCafes}
          selectedId={selectedId}
          hoveredId={hoveredId}
          userLocation={nearMeActive ? location : null}
          onSelect={selectFromMap}
        />
      </div>
    </div>
  );
}
