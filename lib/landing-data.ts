import { getCuratedCoverPhoto } from "@/lib/cafe-photos";
import type { CafeSummary } from "@/lib/cafes";
import { formatPrice, normalize } from "@/lib/format";
import { formatCoords, isValidCoordinates } from "@/lib/geo";
import { safeUrl } from "@/lib/site";

export type LandingStats = {
  totalCafes: number;
  cityCount: number;
  openNowCount: number;
  openLateCount: number;
  minLatte: number | null;
  maxLatte: number | null;
};

export type TownSummary = {
  city: string;
  count: number;
  openNow: number;
  minPrice: number | null;
  maxPrice: number | null;
  centerCoords: string;
  href: string;
};

export type ElevationBand = {
  id: "coastal" | "midland" | "upland" | "other";
  code: string;
  label: string;
  elevationLabel: string;
  summary: string;
  towns: TownSummary[];
  totalCafes: number;
};

export type QuickJumpFilter = {
  label: string;
  href: string;
  count: number;
};

export type FeaturedVerifiedCafe = {
  slug: string;
  name: string;
  city: string;
  tag: string;
  photoAlt: string;
  photoUrl: string;
  photoCredit: string;
  photoSourceHref: string | null;
  priceLabel: string | null;
  openNow: boolean | null;
  coords: string;
};

export type FieldMethodSpec = {
  index: string;
  label: string;
  title: string;
  description: string;
};

export const FIELD_METHOD_SPECS: readonly FieldMethodSpec[] = [
  {
    index: "01",
    label: "Work setup",
    title: "Verified Wi-Fi, outlets, and laptop seats",
    description:
      "Every café is tagged only for what is actually verified. Missing tags read 'Not verified yet' instead of guessed claims.",
  },
  {
    index: "02",
    label: "Latte pricing",
    title: "Exact peso latte bands, not dollar signs",
    description:
      "Each pin shows the entry price for a standard espresso latte in Philippine pesos so you know the range before driving over.",
  },
  {
    index: "03",
    label: "Manila clock",
    title: "Open-now status that handles 2 AM closings",
    description:
      "Schedules are evaluated in Asia/Manila time, handling past-midnight closing shifts and 24-hour stops without stale badges.",
  },
  {
    index: "04",
    label: "Entrance pins",
    title: "Coordinates on the door, not the highway",
    description:
      "Pins use verified entrance coordinates with one-tap launch into Google Maps, Waze, or Apple Maps.",
  },
] as const;

const BAND_CONFIG: readonly {
  id: ElevationBand["id"];
  code: string;
  label: string;
  elevationLabel: string;
  summary: string;
  cities: readonly string[];
}[] = [
  {
    id: "coastal",
    code: "Zone I",
    label: "Coastal Lowlands",
    elevationLabel: "5 to 15 m",
    summary: "Neighborhood espresso bars and heritage spots near Manila Bay and Aguinaldo Highway.",
    cities: ["Cavite City", "Kawit", "Bacoor"],
  },
  {
    id: "midland",
    code: "Zone II",
    label: "Midland Corridor",
    elevationLabel: "35 to 105 m",
    summary: "University-belt study rooms, specialty roasters, and late-night work stops.",
    cities: ["Imus", "General Trias", "Dasmariñas"],
  },
  {
    id: "upland",
    code: "Zone III",
    label: "Coffee Uplands & Taal Ridge",
    elevationLabel: "300 to 640 m",
    summary: "Garden cafés in Silang, Barako farm cooperatives in Amadeo, and caldera-view terraces in Tagaytay.",
    cities: ["Silang", "Amadeo", "Tagaytay"],
  },
];

const FEATURED_CAFE_META = [
  {
    slug: "ruined-project-tagaytay",
    name: "Ruined Project",
    city: "Tagaytay",
    tag: "Crosswinds pine terrace",
    photoAlt: "Ruined Project? open-air garden seating among pine trees in Tagaytay",
  },
  {
    slug: "bag-of-beans",
    name: "Bag of Beans",
    city: "Tagaytay",
    tag: "Taal ridge terrace",
    photoAlt: "Bag of Beans terrace overlooking Taal Volcano in Tagaytay",
  },
  {
    slug: "tsokolateria",
    name: "Tsokolateria",
    city: "Tagaytay",
    tag: "Tablea & native coffee",
    photoAlt: "Tsokolateria artisanal batirol tablea and coffee cups in Tagaytay",
  },
  {
    slug: "caffeena-bacoor",
    name: "Caffeena",
    city: "Bacoor",
    tag: "NOMO specialty bar",
    photoAlt: "Caffeena specialty coffee storefront at NOMO in Bacoor",
  },
] as const;

function extendPriceBounds(
  bounds: { min: number | null; max: number | null },
  priceMin: number | null,
  priceMax: number | null,
) {
  for (const p of [priceMin, priceMax]) {
    if (p == null || !Number.isFinite(p) || p <= 0) continue;
    bounds.min = bounds.min == null ? p : Math.min(bounds.min, p);
    bounds.max = bounds.max == null ? p : Math.max(bounds.max, p);
  }
}

export function buildLandingData(cafes: CafeSummary[]) {
  const byCityKey = new Map<string, { displayName: string; cafes: CafeSummary[] }>();
  const bySlug = new Map<string, CafeSummary>();

  let openNowCount = 0;
  let openLateCount = 0;
  const priceBounds = { min: null as number | null, max: null as number | null };

  for (const cafe of cafes) {
    bySlug.set(cafe.slug, cafe);
    const trimmedCity = cafe.city?.trim();
    if (trimmedCity) {
      const key = normalize(trimmedCity);
      const entry = byCityKey.get(key);
      if (entry) {
        entry.cafes.push(cafe);
      } else {
        byCityKey.set(key, { displayName: trimmedCity, cafes: [cafe] });
      }
    }
    if (cafe.openNow) openNowCount += 1;
    if (cafe.tags.includes("open-late")) openLateCount += 1;
    extendPriceBounds(priceBounds, cafe.priceMin, cafe.priceMax);
  }

  const stats: LandingStats = {
    totalCafes: cafes.length,
    cityCount: byCityKey.size,
    openNowCount,
    openLateCount,
    minLatte: priceBounds.min,
    maxLatte: priceBounds.max,
  };

  const placedCityKeys = new Set<string>();
  const makeTownSummary = (displayCity: string, cityKey = normalize(displayCity)): TownSummary => {
    const items = byCityKey.get(cityKey)?.cafes ?? [];
    const townPrices = { min: null as number | null, max: null as number | null };
    let open = 0;
    let latSum = 0;
    let lngSum = 0;
    let validCount = 0;

    for (const c of items) {
      if (c.openNow) open += 1;
      extendPriceBounds(townPrices, c.priceMin, c.priceMax);
      if (isValidCoordinates(c.lat, c.lng)) {
        latSum += c.lat;
        lngSum += c.lng;
        validCount += 1;
      }
    }

    return {
      city: displayCity,
      count: items.length,
      openNow: open,
      minPrice: townPrices.min,
      maxPrice: townPrices.max,
      centerCoords: validCount > 0 ? formatCoords(latSum / validCount, lngSum / validCount) : "",
      href: `/explore?city=${encodeURIComponent(displayCity)}`,
    };
  };

  const elevationBands: ElevationBand[] = BAND_CONFIG.map((band) => {
    const towns = band.cities.map((city) => {
      const key = normalize(city);
      placedCityKeys.add(key);
      return makeTownSummary(city, key);
    });
    return {
      id: band.id,
      code: band.code,
      label: band.label,
      elevationLabel: band.elevationLabel,
      summary: band.summary,
      towns,
      totalCafes: towns.reduce((sum, t) => sum + t.count, 0),
    };
  });

  // Group any newly added Cavite towns outside BAND_CONFIG in their own band without mislabeling elevation
  const extraEntries = Array.from(byCityKey.entries())
    .filter(([key]) => !placedCityKeys.has(key))
    .sort(([, a], [, b]) => a.displayName.localeCompare(b.displayName));
  if (extraEntries.length > 0) {
    const extraTowns = extraEntries.map(([key, entry]) => makeTownSummary(entry.displayName, key));
    elevationBands.push({
      id: "other",
      code: "Zone IV",
      label: "Additional Cavite Towns",
      elevationLabel: "Cavite",
      summary: "Newly verified cafés across additional Cavite cities and municipalities.",
      towns: extraTowns,
      totalCafes: extraTowns.reduce((sum, t) => sum + t.count, 0),
    });
  }

  const quickJumps: QuickJumpFilter[] = [
    { label: "Open now", href: "/explore?open=1", count: openNowCount },
    {
      label: "Tagaytay",
      href: "/explore?city=Tagaytay",
      count: byCityKey.get(normalize("Tagaytay"))?.cafes.length ?? 0,
    },
    {
      label: "Work-friendly",
      href: "/explore?tags=laptop-friendly",
      count: cafes.filter((c) => c.tags.includes("laptop-friendly")).length,
    },
    {
      label: "≤ ₱150",
      href: "/explore?price=150",
      count: cafes.filter((c) => {
        const p = c.priceMin ?? c.priceMax;
        return p != null && Number.isFinite(p) && p > 0 && p <= 150;
      }).length,
    },
    { label: "Open late", href: "/explore?tags=open-late", count: openLateCount },
  ];

  const featuredCafes: FeaturedVerifiedCafe[] = FEATURED_CAFE_META.flatMap((item) => {
    const photo = getCuratedCoverPhoto(item.slug);
    if (!photo) return [];
    const live = bySlug.get(item.slug);
    const priceLabel = live ? formatPrice(live.priceMin, live.priceMax) : null;
    const coords = live && isValidCoordinates(live.lat, live.lng) ? formatCoords(live.lat, live.lng) : "";
    return [
      {
        slug: item.slug,
        name: live?.name ?? item.name,
        city: live?.city ?? item.city,
        tag: item.tag,
        photoAlt: item.photoAlt,
        photoUrl: photo.url,
        photoCredit: photo.credit,
        photoSourceHref: safeUrl(photo.sourceUrl),
        priceLabel,
        openNow: live ? live.openNow : null,
        coords,
      },
    ];
  });

  return {
    stats,
    elevationBands,
    quickJumps,
    featuredCafes,
  };
}
