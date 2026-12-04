export type CuratedPhoto = {
  url: string;
  credit: string;
  sourceUrl: string | null;
  isCover: boolean;
};

// Only official café-owned photos or openly licensed (CC0 / CC BY-SA) real venue photos
// belong here. Cafés awaiting verified photos fall back to the built-in placeholder UI.
// See docs/review/photo-sourcing-audit.md for the replacement tracker.
const RAW_CURATED_CAFE_PHOTOS: Record<string, CuratedPhoto[]> = {
  "bag-of-beans": [
    {
      url: "/cafes/bag-of-beans/cover.jpg",
      credit: "Bag of Beans Official",
      sourceUrl: "https://bagofbeans.com",
      isCover: true,
    },
    {
      url: "/cafes/bag-of-beans/exterior.jpg",
      credit: "Bag of Beans Official",
      sourceUrl: "https://bagofbeans.com",
      isCover: false,
    },
  ],
  "tsokolateria": [
    {
      url: "/cafes/tsokolateria/cover.jpg",
      credit: "Tsokolateria Artisanal Café (Happy Concept Group)",
      sourceUrl: "https://happyconceptgroup.com/tsokolateria/",
      isCover: true,
    },
    {
      url: "/cafes/tsokolateria/champorado.jpg",
      credit: "Tsokolateria Artisanal Café (Happy Concept Group)",
      sourceUrl: "https://happyconceptgroup.com/tsokolateria/",
      isCover: false,
    },
  ],
  "ruined-project-tagaytay": [
    {
      url: "/cafes/ruined-project-tagaytay/cover.jpg",
      credit: "Ruined Project? Official",
      sourceUrl: "https://facebook.com/ruinedprojectph",
      isCover: true,
    },
  ],
  "caffeena-bacoor": [
    {
      url: "/cafes/caffeena-bacoor/cover.jpg",
      credit: "Wikimedia Commons (CC0)",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Caffeena_caf%C3%A9_storefront_at_NOMO,_Bacoor,_Cavite_%E2%80%94_25_Feb_2022.jpg",
      isCover: true,
    },
  ],
};

// Historical & batch slug aliasing for data resilience
RAW_CURATED_CAFE_PHOTOS["bag-of-beans-tagaytay"] = RAW_CURATED_CAFE_PHOTOS["bag-of-beans"];
RAW_CURATED_CAFE_PHOTOS["tsokolateria-tagaytay"] = RAW_CURATED_CAFE_PHOTOS["tsokolateria"];
RAW_CURATED_CAFE_PHOTOS["ruined-project"] = RAW_CURATED_CAFE_PHOTOS["ruined-project-tagaytay"];
RAW_CURATED_CAFE_PHOTOS["caffeena"] = RAW_CURATED_CAFE_PHOTOS["caffeena-bacoor"];

for (const photos of new Set(Object.values(RAW_CURATED_CAFE_PHOTOS))) {
  for (const photo of photos) Object.freeze(photo);
  Object.freeze(photos);
}

export const CURATED_CAFE_PHOTOS: Readonly<Record<string, readonly Readonly<CuratedPhoto>[]>> =
  Object.freeze(RAW_CURATED_CAFE_PHOTOS);

export function getCuratedPhotos(slug: string): CuratedPhoto[] {
  if (!slug || !Object.hasOwn(CURATED_CAFE_PHOTOS, slug)) return [];
  const photos = CURATED_CAFE_PHOTOS[slug];
  return Array.isArray(photos) ? photos.map((p) => ({ ...p })) : [];
}

export function getCuratedCoverPhoto(slug: string): CuratedPhoto | null {
  if (!slug || !Object.hasOwn(CURATED_CAFE_PHOTOS, slug)) return null;
  const photos = CURATED_CAFE_PHOTOS[slug];
  if (!Array.isArray(photos) || photos.length === 0) return null;
  const cover = photos.find((p) => p.isCover) ?? photos[0];
  return cover ? { ...cover } : null;
}

export function getCuratedCover(slug: string): string | null {
  return getCuratedCoverPhoto(slug)?.url ?? null;
}
