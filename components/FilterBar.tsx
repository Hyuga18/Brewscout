"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Tag } from "@/lib/cafes";
import { FIELD_GUIDES, getFieldGuideBySlug } from "@/lib/field-guides";
import { FieldGuideIcon } from "./FieldGuideIcon";
import {
  type CategorizedTags,
  MobileFilterSheet,
  type RegionOption,
} from "./MobileFilterSheet";
import {
  countMobileSecondaryFilters,
  type Filters,
  PRICE_OPTIONS,
} from "./filters";

export type { RegionOption } from "./MobileFilterSheet";

type Props = {
  filters: Filters;
  cities: string[];
  regions: RegionOption[];
  tags: Tag[];
  locating: boolean;
  savedCount?: number;
  resultCount: number;
  onChange: (next: Filters) => void;
  onResetAll: () => void;
};

const desktopChip =
  "shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 min-h-[38px] text-[13px] font-medium transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const mobileChip =
  "shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 min-h-[44px] text-[13px] font-medium transition-all active:scale-[0.98] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const mobileDismissChip =
  "shrink-0 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium text-espresso cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const chipOn = "border-espresso bg-espresso text-paper shadow-xs ring-1 ring-espresso/30";
const chipOff = "border-line bg-surface text-ink hover:border-ink/40";

export function FilterBar({
  filters,
  cities,
  regions,
  tags,
  locating,
  savedCount = 0,
  resultCount,
  onChange,
  onResetAll,
}: Props) {
  const [searchInput, setSearchInput] = useState(filters.query);
  const [prevQuery, setPrevQuery] = useState(filters.query);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const searchId = useId();
  const mobileFiltersBtnRef = useRef<HTMLButtonElement>(null);
  const wasMobileSheetOpenRef = useRef(false);

  // Sync local search input when filters.query changes externally (e.g. Clear filters)
  if (filters.query !== prevQuery) {
    setPrevQuery(filters.query);
    setSearchInput(filters.query);
  }

  // 250ms debounced search avoids URL thrashing and input lag
  useEffect(() => {
    if (searchInput === filters.query) return;
    const timer = setTimeout(() => {
      onChange({ ...filters, query: searchInput });
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, filters, onChange]);

  // Keyboard shortcut: '/' focuses search (disabled while mobile filter modal is open)
  useEffect(() => {
    if (mobileSheetOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "") &&
        !(document.activeElement as HTMLElement)?.isContentEditable
      ) {
        e.preventDefault();
        document.getElementById(searchId)?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchId, mobileSheetOpen]);

  // Escape closes desktop vibes drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  // Return focus to Filters trigger button when mobile sheet closes
  useEffect(() => {
    if (mobileSheetOpen) {
      wasMobileSheetOpenRef.current = true;
    } else if (wasMobileSheetOpenRef.current) {
      wasMobileSheetOpenRef.current = false;
      mobileFiltersBtnRef.current?.focus();
    }
  }, [mobileSheetOpen]);

  const closeMobileSheet = useCallback(() => {
    setMobileSheetOpen(false);
  }, []);

  const handleResetAll = useCallback(() => {
    setSearchInput("");
    onResetAll();
  }, [onResetAll]);

  const toggleTag = (slug: string) =>
    onChange({
      ...filters,
      tags: filters.tags.includes(slug)
        ? filters.tags.filter((t) => t !== slug)
        : [...filters.tags, slug],
    });

  const categorized: CategorizedTags[] = [
    {
      key: "work",
      label: "Work & Study",
      items: tags.filter((t) => t.category === "work"),
    },
    {
      key: "coffee",
      label: "Coffee & Craft",
      items: tags.filter((t) => t.category === "coffee"),
    },
    {
      key: "vibe",
      label: "Vibe & Atmosphere",
      items: tags.filter((t) => t.category === "vibe"),
    },
    {
      key: "practical",
      label: "Practical Amenities",
      items: tags.filter(
        (t) => t.category === "hours" || t.category === "practical" || t.category === "location",
      ),
    },
  ].filter((group) => group.items.length > 0);

  const activeTagCount = filters.tags.length;
  const mobileSecondaryCount = countMobileSecondaryFilters(filters);

  const activeRegion = regions.find(
    (r) => r.cities.length > 0 && r.cities.join(",") === filters.city,
  );
  const activeCityLabel = activeRegion ? activeRegion.label : filters.city;
  const activeGuideLabel = filters.guide
    ? (getFieldGuideBySlug(filters.guide)?.title ?? filters.guide)
    : null;

  return (
    <div className="flex flex-col gap-2">
      {/* Search input — clean short placeholder at all widths, desktop-only '/' hint */}
      <div className="relative flex items-center">
        <svg
          className="pointer-events-none absolute left-3.5 size-4 text-muted"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="2"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
          />
        </svg>
        <input
          id={searchId}
          type="search"
          aria-label="Search cafés by name, city, or tag"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search cafés, cities, vibes"
          className="w-full min-h-[44px] rounded-xl border border-line bg-surface py-2.5 pl-10 pr-11 text-base lg:text-sm text-ink placeholder:text-muted transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent shadow-2xs [&::-webkit-search-cancel-button]:appearance-none"
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              onChange({ ...filters, query: "" });
            }}
            className="absolute right-0.5 flex size-11 items-center justify-center rounded-full text-muted hover:bg-line/60 hover:text-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Clear search"
          >
            <svg
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none hidden lg:inline-flex absolute right-3 items-center justify-center rounded border border-line bg-surface-sub px-1.5 py-0.5 text-[11px] font-semibold text-muted"
          >
            /
          </kbd>
        )}
      </div>

      {/* MOBILE COMPACT CONTROL STRIP (< lg): Open now + Filters button */}
      <div className="flex items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => onChange({ ...filters, openNow: !filters.openNow })}
          className={`${mobileChip} ${
            filters.openNow
              ? "border-open/40 bg-open-bg text-open font-semibold ring-1 ring-open/30"
              : chipOff
          }`}
          aria-pressed={filters.openNow}
        >
          <span
            className={`size-2 rounded-full shrink-0 ${
              filters.openNow ? "bg-open" : "bg-muted/60"
            }`}
            aria-hidden="true"
          />
          <span>Open now</span>
        </button>

        <button
          ref={mobileFiltersBtnRef}
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          aria-expanded={mobileSheetOpen}
          aria-controls="mobile-filters-sheet"
          className={`${mobileChip} ${
            mobileSecondaryCount > 0
              ? "border-espresso bg-espresso text-paper font-semibold shadow-2xs"
              : chipOff
          }`}
        >
          <svg
            className="size-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="7" y1="12" x2="17" y2="12" />
            <line x1="10" y1="18" x2="14" y2="18" />
          </svg>
          <span>Filters</span>
          {mobileSecondaryCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-paper px-1.5 text-[12px] font-bold text-espresso tabular-nums">
              {mobileSecondaryCount}
            </span>
          )}
        </button>
      </div>

      {/* MOBILE ACTIVE SECONDARY FILTER DISMISS CHIPS (only shown when active; 44px touch height) */}
      {mobileSecondaryCount > 0 && (
        <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] lg:hidden">
          {activeCityLabel && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, city: null })}
              className={`${mobileDismissChip} border-espresso/20 bg-espresso/10`}
              aria-label={`Remove ${activeCityLabel} filter`}
            >
              <span>{activeCityLabel}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {filters.maxPrice != null && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, maxPrice: null })}
              className={`${mobileDismissChip} border-espresso/20 bg-espresso/10 tabular-nums`}
              aria-label={`Remove latte under ₱${filters.maxPrice} filter`}
            >
              <span>≤ ₱{filters.maxPrice}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {activeGuideLabel && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, guide: null })}
              className={`${mobileDismissChip} border-accent/30 bg-accent/15`}
              aria-label={`Remove ${activeGuideLabel} route filter`}
            >
              <span>{activeGuideLabel}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {filters.savedOnly && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, savedOnly: false })}
              className={`${mobileDismissChip} border-accent/30 bg-accent/15`}
              aria-label="Remove Scoutlist filter"
            >
              <span>Scoutlist</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {filters.nearMe && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, nearMe: false })}
              className={`${mobileDismissChip} border-espresso/20 bg-espresso/10`}
              aria-label="Turn off Near me sorting"
            >
              <span>{locating ? "Locating…" : "Near me"}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
          {filters.tags.map((slug) => {
            const label = tags.find((t) => t.slug === slug)?.name ?? slug;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => toggleTag(slug)}
                className={`${mobileDismissChip} border-espresso/20 bg-espresso/10`}
                aria-label={`Remove ${label} vibe filter`}
              >
                <span>{label}</span>
                <span aria-hidden="true">×</span>
              </button>
            );
          })}
        </div>
      )}

      {/* DESKTOP DIRECT FILTER CONTROLS (lg+) */}
      <div className="hidden lg:flex lg:flex-col lg:gap-2">
        {/* Curated Field Guide Routes (Line SVGs, zero emojis) */}
        <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none]">
          <span className="text-[13px] font-semibold text-muted shrink-0 mr-0.5">Routes:</span>
          {FIELD_GUIDES.map((guide) => {
            const active = filters.guide === guide.slug;
            return (
              <button
                key={guide.slug}
                type="button"
                onClick={() =>
                  onChange({
                    ...filters,
                    guide: active ? null : guide.slug,
                  })
                }
                aria-pressed={active}
                className={`shrink-0 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "border-accent bg-accent/20 text-espresso font-semibold shadow-2xs ring-1 ring-accent/30"
                    : "border-line/80 bg-surface-sub text-ink/85 hover:border-ink/30 hover:bg-surface"
                }`}
              >
                <FieldGuideIcon icon={guide.icon} className="size-3.5 shrink-0 text-accent" />
                <span>{guide.title}</span>
                {active && (
                  <span className="ml-0.5 text-[13px] text-espresso font-bold" aria-hidden="true">
                    ×
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Primary Action Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...filters, nearMe: !filters.nearMe })}
            className={`${desktopChip} ${
              filters.nearMe ? "border-espresso bg-espresso text-paper shadow-2xs" : chipOff
            }`}
            aria-pressed={filters.nearMe}
          >
            <svg
              className={`size-3.5 ${locating ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
              />
            </svg>
            <span>{locating ? "Locating…" : "Near me"}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...filters, openNow: !filters.openNow })}
            className={`${desktopChip} ${
              filters.openNow
                ? "border-open/40 bg-open-bg text-open font-semibold ring-1 ring-open/30"
                : chipOff
            }`}
            aria-pressed={filters.openNow}
          >
            <span
              className={`size-1.5 rounded-full shrink-0 ${
                filters.openNow ? "bg-open" : "bg-muted/60"
              }`}
              aria-hidden="true"
            />
            <span>Open now</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ ...filters, savedOnly: !filters.savedOnly })}
            aria-label={
              savedCount > 0
                ? `Scoutlist, ${savedCount} saved ${savedCount === 1 ? "café" : "cafés"}`
                : "Scoutlist"
            }
            aria-pressed={filters.savedOnly}
            className={`${desktopChip} ${
              filters.savedOnly
                ? "border-accent bg-accent/15 text-espresso font-semibold ring-1 ring-accent/30"
                : chipOff
            }`}
          >
            <svg
              aria-hidden="true"
              className={`size-3.5 transition-transform duration-150 ${
                filters.savedOnly ? "fill-accent stroke-accent" : "fill-none stroke-current"
              }`}
              viewBox="0 0 24 24"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            <span>Scoutlist</span>
            {savedCount > 0 && (
              <span
                aria-hidden="true"
                className={`flex h-5 min-w-5 px-1 items-center justify-center rounded-full text-[12px] font-bold tabular-nums ${
                  filters.savedOnly ? "bg-accent text-paper" : "bg-line/80 text-muted"
                }`}
              >
                {savedCount}
              </span>
            )}
          </button>

          <div className="relative">
            <select
              aria-label="City"
              value={filters.city ?? ""}
              onChange={(e) => onChange({ ...filters, city: e.target.value || null })}
              className={`${desktopChip} ${filters.city ? chipOn : chipOff} appearance-none pr-7 bg-[length:10px] bg-[right_0.6rem_center] bg-no-repeat`}
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23888' stroke-width='1.5'/%3E%3C/svg%3E\")",
              }}
            >
              <option value="" className="bg-surface text-ink">
                All cities
              </option>
              {cities.map((city) => (
                <option key={city} value={city} className="bg-surface text-ink">
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              aria-label="Latte price"
              value={filters.maxPrice ?? ""}
              onChange={(e) =>
                onChange({
                  ...filters,
                  maxPrice: e.target.value ? Number(e.target.value) : null,
                })
              }
              className={`${desktopChip} ${filters.maxPrice ? chipOn : chipOff} appearance-none pr-7 bg-[length:10px] bg-[right_0.6rem_center] bg-no-repeat`}
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23888' stroke-width='1.5'/%3E%3C/svg%3E\")",
              }}
            >
              <option value="" className="bg-surface text-ink">
                Any price
              </option>
              {PRICE_OPTIONS.map((price) => (
                <option key={price} value={price} className="bg-surface text-ink">
                  Latte ≤ ₱{price}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(!drawerOpen)}
            aria-controls="vibes-filter-drawer"
            aria-expanded={drawerOpen}
            className={`${desktopChip} ${
              activeTagCount > 0
                ? "border-accent bg-accent/15 text-espresso font-semibold"
                : chipOff
            }`}
          >
            <span>Vibes</span>
            {activeTagCount > 0 && (
              <span className="flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-accent text-[12px] text-paper font-bold tabular-nums">
                {activeTagCount}
              </span>
            )}
            <svg
              className={`size-3.5 transition-transform duration-150 ${
                drawerOpen ? "rotate-180" : ""
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
        </div>

        {/* Desktop Categorized Tag Drawer */}
        {drawerOpen && (
          <div
            id="vibes-filter-drawer"
            className="mt-0.5 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-xs"
          >
            {categorized.map((group) => (
              <div key={group.key}>
                <div className="text-[13px] font-semibold text-muted">{group.label}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {group.items.map((tag) => {
                    const on = filters.tags.includes(tag.slug);
                    return (
                      <button
                        key={tag.slug}
                        type="button"
                        onClick={() => toggleTag(tag.slug)}
                        aria-pressed={on}
                        className={`min-h-[34px] rounded-full px-3 py-1 text-[13px] font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          on
                            ? "bg-espresso text-paper shadow-2xs"
                            : "bg-surface-sub text-ink hover:bg-line/60"
                        }`}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portaled Mobile Slide-Up Filter Sheet (paints cleanly above z-30 header) */}
      <MobileFilterSheet
        open={mobileSheetOpen}
        filters={filters}
        cities={cities}
        regions={regions}
        categorizedTags={categorized}
        locating={locating}
        savedCount={savedCount}
        resultCount={resultCount}
        onChange={onChange}
        onToggleTag={toggleTag}
        onResetAll={handleResetAll}
        onClose={closeMobileSheet}
      />
    </div>
  );
}
