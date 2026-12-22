import type { CafeSummary } from "./cafes";
import { goodFor, WORK_TAGS } from "./facts";
import { cafeStatus, normalize, opensLate } from "./format";
import { distanceMeters, type LatLng } from "./geo";

export type Filters = {
  query: string;
  city: string | null;
  tags: string[];
  maxPrice: number | null;
  openNow: boolean;
  work: boolean;
  late: boolean;
  nearMe: boolean;
  savedOnly: boolean;
};

export const NO_FILTERS: Filters = {
  query: "",
  city: null,
  tags: [],
  maxPrice: null,
  openNow: false,
  work: false,
  late: false,
  nearMe: false,
  savedOnly: false,
};

export function parseFilters(params: { get: (name: string) => string | null }): Filters {
  const price = Number(params.get("price"));
  return {
    query: params.get("q") ?? "",
    city: params.get("city") || null,
    tags: [...new Set(params.get("tags")?.split(",").filter(Boolean))],
    maxPrice: Number.isFinite(price) && price > 0 ? price : null,
    openNow: params.get("open") === "1",
    work: params.get("work") === "1",
    late: params.get("late") === "1",
    nearMe: params.get("sort") === "near",
    savedOnly: params.get("saved") === "1",
  };
}

/** The home page address for these filters, so a filtered list can be shared. */
export function filtersToHref(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.city) params.set("city", filters.city);
  if (filters.tags.length) params.set("tags", filters.tags.join(","));
  if (filters.maxPrice) params.set("price", String(filters.maxPrice));
  if (filters.openNow) params.set("open", "1");
  if (filters.work) params.set("work", "1");
  if (filters.late) params.set("late", "1");
  if (filters.nearMe) params.set("sort", "near");
  if (filters.savedOnly) params.set("saved", "1");
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/** The lowest latte price on record. */
export const latteFrom = (cafe: Pick<CafeSummary, "priceMin" | "priceMax">) => cafe.priceMin ?? cafe.priceMax;

/** Matching cafés, open ones first, then nearest (when `from` is known) or A to Z. */
export function listCafes(
  cafes: CafeSummary[],
  filters: Filters,
  now: number,
  saved: ReadonlySet<string>,
  from: LatLng | null = null,
) {
  const q = normalize(filters.query.trim());
  const cities = filters.city?.split(",").map((c) => normalize(c.trim()));
  return cafes
    .filter((cafe) => {
      const price = latteFrom(cafe);
      return (
        (!q || normalize([cafe.name, cafe.city, ...goodFor(cafe.tags), ...cafe.tags].join(" ")).includes(q)) &&
        (!cities || cities.includes(normalize(cafe.city ?? ""))) &&
        filters.tags.every((tag) => cafe.tags.includes(tag)) &&
        (!filters.maxPrice || (price != null && price <= filters.maxPrice)) &&
        (!filters.work || WORK_TAGS.some((tag) => cafe.tags.includes(tag))) &&
        (!filters.late || opensLate(cafe, now)) &&
        (!filters.savedOnly || saved.has(cafe.id))
      );
    })
    .map((cafe) => ({
      cafe,
      open: cafeStatus(cafe, now).open,
      distance: from && distanceMeters(from, cafe),
    }))
    .filter((row) => !filters.openNow || row.open)
    .sort(
      (a, b) =>
        Number(b.open) - Number(a.open) ||
        (a.distance != null && b.distance != null
          ? a.distance - b.distance
          : a.cafe.name.localeCompare(b.cafe.name)),
    );
}

/** The page heading: what is on the list right now, as a sentence. */
export function headline(filters: Filters, count: number, open: number): string {
  if (!count) return filters.savedOnly ? "Nothing saved here yet" : "Nothing fits all of that";
  const cafes = `${count} ${filters.savedOnly ? "saved " : ""}${count === 1 ? "café" : "cafés"}`;
  const traits = [
    filters.work && "for work",
    filters.tags.includes("with-view") && "with a view",
    filters.late && "open past 10 PM",
    filters.maxPrice && `with a latte at ₱${filters.maxPrice} or less`,
  ]
    .filter(Boolean)
    .join(", ");
  const place = `in ${filters.city?.replaceAll(",", ", ") ?? "Cavite"}`;
  const openNow = open < count ? `, ${open || "none"} open now` : count === 1 ? ", open now" : ", all open now";
  return [cafes, filters.openNow && "open now", traits, place].filter(Boolean).join(" ") + (filters.openNow ? "" : openNow);
}
