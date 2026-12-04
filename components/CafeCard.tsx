"use client";

import React, { memo } from "react";
import Link from "next/link";
import { BookmarkButton } from "./BookmarkButton";
import type { CafeSummary, Tag } from "@/lib/cafes";
import { formatPrice } from "@/lib/format";
import { formatDistance } from "@/lib/geo";

type Props = {
  cafe: CafeSummary;
  tagNames: Map<string, Tag>;
  distance: number | null;
  selected: boolean;
  onSelect: () => void;
  onHover?: (id: string | null) => void;
};

export const CafeCard = memo(function CafeCard({
  cafe,
  tagNames,
  distance,
  selected,
  onSelect,
  onHover,
}: Props) {
  const price = formatPrice(cafe.priceMin, cafe.priceMax);

  const handleMouseEnter = () => {
    onHover?.(cafe.id);
  };
  const handleMouseLeave = () => {
    onHover?.(null);
  };

  const highlightedTags = cafe.tags.slice(0, 3).map((slug) => {
    const meta = tagNames.get(slug);
    return {
      slug,
      name: meta?.name ?? slug,
      category: meta?.category ?? "practical",
    };
  });

  return (
    <li
      id={`cafe-${cafe.id}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onSelect}
      className={`group relative flex items-center gap-3 rounded-2xl border p-2.5 transition-all duration-150 cursor-pointer focus-within:ring-2 focus-within:ring-accent ${
        selected
          ? "border-accent bg-accent/[0.05] shadow-xs ring-1 ring-accent/30"
          : "border-line bg-surface hover:border-ink/30 hover:shadow-2xs"
      }`}
    >
      {/* Compact Media Window — unobstructed photo */}
      <Link
        href={`/cafe/${cafe.slug}`}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
        aria-hidden="true"
        className="relative size-[76px] sm:size-20 shrink-0 overflow-hidden rounded-lg bg-surface-sub border border-line/60"
      >
        {cafe.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cafe.coverUrl}
            alt=""
            className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-surface-sub text-espresso/40">
            <svg
              className="size-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
              <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
              <line x1="6" y1="1" x2="6" y2="4" />
              <line x1="10" y1="1" x2="10" y2="4" />
              <line x1="14" y1="1" x2="14" y2="4" />
            </svg>
          </div>
        )}
      </Link>

      {/* Compact Information Stack: Name + Price on line 1, Status + City on line 2, Tags on line 3 */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-1.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2 min-w-0">
              <h3 className="font-display text-[15px] font-semibold leading-snug text-ink group-hover:text-espresso transition-colors truncate">
                <Link
                  href={`/cafe/${cafe.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent rounded"
                >
                  {cafe.name}
                </Link>
              </h3>
              {price && (
                <span className="shrink-0 text-[13px] font-semibold text-espresso tabular-nums">
                  {price}
                </span>
              )}
            </div>

            <div className="mt-0.5 flex items-center gap-1.5 text-[13px] leading-snug text-muted truncate">
              <span
                className={`inline-flex items-center gap-1 shrink-0 font-medium ${
                  cafe.openNow ? "text-open" : "text-muted"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${cafe.openNow ? "bg-open" : "bg-muted/60"}`}
                  aria-hidden="true"
                />
                {cafe.openNow ? "Open" : "Closed"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                {cafe.city ? cafe.city : "Cavite"}
                {distance != null && ` · ${formatDistance(distance)}`}
              </span>
            </div>
          </div>

          <div className="z-10 -mr-1.5 -mt-1.5 shrink-0">
            <BookmarkButton cafeId={cafe.id} cafeName={cafe.name} size="sm" />
          </div>
        </div>

        {/* Semantic Tag Ribbon */}
        {highlightedTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {highlightedTags.map((tag) => {
              const isCoffee = tag.category === "coffee";
              const isVibe = tag.category === "vibe";

              return (
                <span
                  key={tag.slug}
                  className={`rounded-full px-2 py-0.5 text-[13px] leading-tight font-medium border ${
                    isCoffee
                      ? "bg-espresso/10 text-espresso border-espresso/15 font-semibold"
                      : isVibe
                        ? "bg-accent/10 text-accent border-accent/20"
                        : "bg-surface-sub text-ink-sub border-line"
                  }`}
                >
                  {tag.name}
                </span>
              );
            })}
            {cafe.tags.length > 3 && (
              <span className="text-[13px] font-medium text-muted">+{cafe.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </li>
  );
});
