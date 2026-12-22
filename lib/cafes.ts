import { cacheLife } from "next/cache";
import { getCuratedPhotos } from "./cafe-photos";
import { getCuratedSocials } from "./cafe-socials";
import { parsePoint } from "./geo";
import { isSupabaseConfigured, photoUrl, supabase } from "./supabase";

// Roughly the middle of Cavite; 100 km covers the whole province.
const CAVITE_CENTER = { lat: 14.28, lng: 120.87 };
const CAVITE_RADIUS_M = 100_000;

export type OpeningWindow = { dayOfWeek: number; opens: string; closes: string };

export type CafeSummary = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  lat: number;
  lng: number;
  priceMin: number | null;
  priceMax: number | null;
  is24h: boolean;
  hours: OpeningWindow[];
  tags: string[];
};

export type CafeDetail = CafeSummary & {
  address: string | null;
  description: string | null;
  fbUrl: string | null;
  igUrl: string | null;
  website: string | null;
  updatedAt: string;
  photos: { url: string; credit: string; sourceUrl: string | null; isCover: boolean }[];
};

type NearRow = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  lat: number;
  lng: number;
  price_min: number | null;
  price_max: number | null;
};

type HoursRow = { day_of_week: number; opens: string; closes: string };

type ExtrasRow = {
  id: string;
  is_24h: boolean;
  cafe_hours: HoursRow[];
  cafe_tags: { tags: { slug: string } | null }[];
};

function toOpeningWindows(rows: HoursRow[]): OpeningWindow[] {
  return rows
    .map((h) => ({ dayOfWeek: h.day_of_week, opens: h.opens, closes: h.closes }))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.opens.localeCompare(b.opens));
}

/** Every published café (status `verified` in the database), cached for about a minute. */
export async function getCafes(): Promise<CafeSummary[]> {
  "use cache";
  cacheLife("minutes");

  if (!isSupabaseConfigured) {
    return [];
  }

  const [near, extras] = await Promise.all([
    supabase.rpc("cafes_near", {
      p_lat: CAVITE_CENTER.lat,
      p_lng: CAVITE_CENTER.lng,
      radius_m: CAVITE_RADIUS_M,
    }),
    supabase
      .from("cafes")
      .select("id, is_24h, cafe_hours(day_of_week, opens, closes), cafe_tags(tags(slug))"),
  ]);
  if (near.error) throw new Error(`Failed to load cafés: ${near.error.message}`);
  if (extras.error) throw new Error(`Failed to load café hours and tags: ${extras.error.message}`);

  const extrasById = new Map((extras.data as unknown as ExtrasRow[]).map((row) => [row.id, row]));

  return (near.data as NearRow[]).map((row) => {
    const extra = extrasById.get(row.id);
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      city: row.city,
      lat: row.lat,
      lng: row.lng,
      priceMin: row.price_min,
      priceMax: row.price_max,
      is24h: extra?.is_24h ?? false,
      hours: toOpeningWindows(extra?.cafe_hours ?? []),
      tags: extra?.cafe_tags.flatMap((ct) => (ct.tags ? [ct.tags.slug] : [])) ?? [],
    };
  });
}

/** When the cached pages were built. Opening hours are shown as of this moment until the browser's clock takes over. */
export async function getAsOf(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  return Date.now();
}

type DetailRow = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  location: string;
  address: string | null;
  description: string | null;
  price_min: number | null;
  price_max: number | null;
  is_24h: boolean;
  fb_url: string | null;
  ig_url: string | null;
  website: string | null;
  cafe_hours: HoursRow[];
  updated_at: string;
  cafe_tags: { tags: { slug: string } | null }[];
  photos: { storage_path: string; credit: string; source_url: string | null; is_cover: boolean }[];
};

export async function getCafeBySlug(slug: string): Promise<CafeDetail | null> {
  "use cache";
  cacheLife("minutes");

  if (!isSupabaseConfigured) {
    return null;
  }

  const { data, error } = await supabase
    .from("cafes")
    .select(
      `id, name, slug, city, location, address, description, price_min, price_max, is_24h,
       fb_url, ig_url, website, updated_at,
       cafe_hours(day_of_week, opens, closes),
       cafe_tags(tags(slug)),
       photos(storage_path, credit, source_url, is_cover)`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load café: ${error.message}`);
  if (!data) return null;

  const row = data as unknown as DetailRow;
  const { lat, lng } = parsePoint(row.location);
  const photos = [...row.photos]
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover))
    .flatMap((p) => {
      const resolvedUrl = photoUrl(p.storage_path);
      return resolvedUrl
        ? [{ url: resolvedUrl, credit: p.credit, sourceUrl: p.source_url, isCover: p.is_cover }]
        : [];
    });

  const effectivePhotos = photos.length > 0 ? photos : getCuratedPhotos(row.slug);

  const curatedSocials = getCuratedSocials(row.slug);
  const fbUrl = row.fb_url || curatedSocials?.fbUrl || null;
  const igUrl = row.ig_url || curatedSocials?.igUrl || null;
  const website = row.website || curatedSocials?.website || null;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    city: row.city,
    lat,
    lng,
    priceMin: row.price_min,
    priceMax: row.price_max,
    tags: row.cafe_tags.flatMap((ct) => (ct.tags ? [ct.tags.slug] : [])),
    address: row.address,
    description: row.description,
    is24h: row.is_24h,
    fbUrl,
    igUrl,
    website,
    updatedAt: row.updated_at,
    hours: toOpeningWindows(row.cafe_hours),
    photos: effectivePhotos,
  };
}
