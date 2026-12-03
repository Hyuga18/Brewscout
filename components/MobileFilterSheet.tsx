"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Tag } from "@/lib/cafes";
import { FIELD_GUIDES } from "@/lib/field-guides";
import { FieldGuideIcon } from "./FieldGuideIcon";
import { type Filters, hasActiveFilters, PRICE_OPTIONS } from "./filters";

export type RegionOption = {
  label: string;
  cities: string[];
};

export type CategorizedTags = {
  key: string;
  label: string;
  items: Tag[];
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const mobileChip =
  "shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 min-h-[44px] text-[13px] font-medium transition-all active:scale-[0.98] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const chipOn = "border-espresso bg-espresso text-paper shadow-xs ring-1 ring-espresso/30";
const chipOff = "border-line bg-surface text-ink hover:border-ink/40";

type RegionPillsProps = {
  regions: RegionOption[];
  activeCity: string | null;
  onSelectCity: (city: string | null) => void;
  variant: "desktop" | "mobile";
};

export function RegionPills({
  regions,
  activeCity,
  onSelectCity,
  variant,
}: RegionPillsProps) {
  return (
    <>
      {regions.map((region) => {
        const regionQuery = region.cities.join(",");
        const isActive =
          region.cities.length === 0 ? activeCity == null : activeCity === regionQuery;
        const baseClass =
          variant === "mobile"
            ? `${mobileChip} ${isActive ? chipOn : chipOff}`
            : `shrink-0 inline-flex items-center min-h-[36px] rounded-full px-3 py-1 text-[13px] font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isActive
                  ? "bg-espresso text-paper shadow-2xs font-semibold"
                  : "bg-surface border border-line text-muted hover:border-ink/30 hover:text-ink"
              }`;

        return (
          <button
            key={region.label}
            type="button"
            onClick={() => onSelectCity(region.cities.length === 0 ? null : regionQuery)}
            aria-pressed={isActive}
            className={baseClass}
          >
            {region.label}
          </button>
        );
      })}
    </>
  );
}

type Props = {
  open: boolean;
  filters: Filters;
  cities: string[];
  regions: RegionOption[];
  categorizedTags: CategorizedTags[];
  locating: boolean;
  savedCount: number;
  resultCount: number;
  onChange: (next: Filters) => void;
  onToggleTag: (slug: string) => void;
  onResetAll: () => void;
  onClose: () => void;
};

export function MobileFilterSheet({
  open,
  filters,
  cities,
  regions,
  categorizedTags,
  locating,
  savedCount,
  resultCount,
  onChange,
  onToggleTag,
  onResetAll,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Focus initial control, trap Tab/Shift+Tab, close on Escape, and lock body scroll
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = [
          ...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ].filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const canReset = hasActiveFilters(filters) || filters.nearMe;

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        id="mobile-filters-sheet"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-filters-title"
        className="relative z-10 flex max-h-[86dvh] flex-col rounded-t-3xl border-t border-line bg-paper shadow-[0_-16px_40px_rgba(31,22,16,0.2)]"
      >
        {/* Sheet Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
          <h2
            id="mobile-filters-title"
            className="font-display text-lg font-semibold text-espresso"
          >
            Filters
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-surface-sub hover:text-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg
              className="size-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Sheet Scrollable Filter Groups */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-5">
          {/* Quick toggles */}
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold text-muted">Quick toggles</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...filters, nearMe: !filters.nearMe })}
                aria-pressed={filters.nearMe}
                className={`${mobileChip} ${filters.nearMe ? chipOn : chipOff}`}
              >
                <svg
                  className={`size-4 ${locating ? "animate-spin" : ""}`}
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
                onClick={() => onChange({ ...filters, savedOnly: !filters.savedOnly })}
                aria-pressed={filters.savedOnly}
                aria-label={
                  savedCount > 0
                    ? `Scoutlist, ${savedCount} saved ${savedCount === 1 ? "café" : "cafés"}`
                    : "Scoutlist"
                }
                className={`${mobileChip} ${
                  filters.savedOnly
                    ? "border-accent bg-accent/15 text-espresso font-semibold ring-1 ring-accent/30"
                    : chipOff
                }`}
              >
                <svg
                  aria-hidden="true"
                  className={`size-4 ${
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
                    className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent/20 px-1.5 text-[12px] font-bold text-espresso tabular-nums"
                  >
                    {savedCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Region & City */}
          <div className="space-y-2.5">
            <h3 className="text-[13px] font-semibold text-muted">Area in Cavite</h3>
            <div className="flex flex-wrap gap-2">
              <RegionPills
                regions={regions}
                activeCity={filters.city}
                onSelectCity={(city) => onChange({ ...filters, city })}
                variant="mobile"
              />
            </div>

            <select
              aria-label="Specific city"
              value={cities.includes(filters.city ?? "") ? (filters.city ?? "") : ""}
              onChange={(e) => onChange({ ...filters, city: e.target.value || null })}
              className="w-full min-h-[44px] rounded-xl border border-line bg-surface px-3.5 py-2 text-base text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">All cities / municipalities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Max Latte Price */}
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold text-muted">Max latte price</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...filters, maxPrice: null })}
                aria-pressed={filters.maxPrice == null}
                className={`${mobileChip} ${filters.maxPrice == null ? chipOn : chipOff}`}
              >
                Any price
              </button>
              {PRICE_OPTIONS.map((price) => {
                const active = filters.maxPrice === price;
                return (
                  <button
                    key={price}
                    type="button"
                    onClick={() => onChange({ ...filters, maxPrice: active ? null : price })}
                    aria-pressed={active}
                    className={`${mobileChip} tabular-nums ${active ? chipOn : chipOff}`}
                  >
                    ≤ ₱{price}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Curated Routes */}
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold text-muted">Curated routes</h3>
            <div className="flex flex-wrap gap-2">
              {FIELD_GUIDES.map((guide) => {
                const active = filters.guide === guide.slug;
                return (
                  <button
                    key={guide.slug}
                    type="button"
                    onClick={() => onChange({ ...filters, guide: active ? null : guide.slug })}
                    aria-pressed={active}
                    className={`${mobileChip} ${
                      active
                        ? "border-accent bg-accent/20 text-espresso font-semibold ring-1 ring-accent/30"
                        : chipOff
                    }`}
                  >
                    <FieldGuideIcon icon={guide.icon} className="size-4 text-accent" />
                    <span>{guide.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categorized Vibes */}
          {categorizedTags.map((group) => (
            <div key={group.key} className="space-y-2">
              <h3 className="text-[13px] font-semibold text-muted">{group.label}</h3>
              <div className="flex flex-wrap gap-2">
                {group.items.map((tag) => {
                  const on = filters.tags.includes(tag.slug);
                  return (
                    <button
                      key={tag.slug}
                      type="button"
                      onClick={() => onToggleTag(tag.slug)}
                      aria-pressed={on}
                      className={`${mobileChip} ${on ? chipOn : chipOff}`}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Sheet Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-paper px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            disabled={!canReset}
            onClick={onResetAll}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-espresso px-5 py-2 text-sm font-semibold text-paper shadow-xs hover:bg-ink active:scale-[0.99] transition-all cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Show {resultCount} {resultCount === 1 ? "café" : "cafés"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
