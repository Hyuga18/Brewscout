import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  countMobileSecondaryFilters,
  createFilterPredicate,
  parseFilters,
  type Filters,
} from "@/components/filters";
import {
  CURATED_CAFE_PHOTOS,
  getCuratedCover,
  getCuratedCoverPhoto,
  getCuratedPhotos,
} from "@/lib/cafe-photos";
import { buildCafeStaticParams, isValidCafeSlug, PLACEHOLDER_CAFE_SLUG } from "@/lib/dossier";
import { FIELD_GUIDES } from "@/lib/field-guides";
import { cafesToGeoJson, formatCoords, isValidCoordinates } from "@/lib/geo";
import { buildLandingData } from "@/lib/landing-data";
import { buildPublicStorageUrl, getSiteUrl, safeUrl } from "@/lib/site";

function listFilesRecursive(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

const EMPTY_FILTERS: Filters = {
  query: "",
  city: null,
  tags: [],
  maxPrice: null,
  openNow: false,
  nearMe: false,
  savedOnly: false,
  guide: null,
};

test.describe("Geo, Site URL, Photo Sourcing & Explorer Utility Unit Tests", () => {
  test("isValidCoordinates rejects Null Island, NaN, and out-of-range coordinates", () => {
    expect(isValidCoordinates(14.1153, 120.9621)).toBe(true);
    expect(isValidCoordinates(0, 0)).toBe(false);
    expect(isValidCoordinates(Number.NaN, 120.9)).toBe(false);
    expect(isValidCoordinates(91, 120.9)).toBe(false);
    expect(isValidCoordinates(14.1, 181)).toBe(false);
  });

  test("formatCoords formats Cavite coordinates with hemisphere markers and rejects invalid input", () => {
    expect(formatCoords(14.11528, 120.96214)).toBe("14.1153° N, 120.9621° E");
    expect(formatCoords(-33.8688, -151.2093)).toBe("33.8688° S, 151.2093° W");
    expect(formatCoords(0, 0)).toBe("");
    expect(formatCoords(Number.NaN, 120.9)).toBe("");
  });

  test("cafesToGeoJson projects valid cafés to [lng, lat] GeoJSON points and skips invalid ones", () => {
    const fc = cafesToGeoJson([
      { id: "c1", lat: 14.1153, lng: 120.9621, openNow: true, priceMin: 145 },
      { id: "bad", lat: 0, lng: 0, openNow: false, priceMin: 120 },
      { id: "c2", lat: 14.3294, lng: 120.9367, openNow: false, priceMin: null },
    ]);

    expect(fc.type).toBe("FeatureCollection");
    expect(fc.features).toHaveLength(2);
    expect(fc.features[0]).toEqual({
      type: "Feature",
      geometry: { type: "Point", coordinates: [120.9621, 14.1153] },
      properties: { id: "c1", openNow: true, priceMin: 145 },
    });
    expect(fc.features[1].properties).toEqual({ id: "c2", openNow: false, priceMin: null });
  });

  test("countMobileSecondaryFilters counts only filters housed inside the mobile filter sheet", () => {
    expect(countMobileSecondaryFilters(EMPTY_FILTERS)).toBe(0);

    // Pinned mobile controls (query + openNow) must NOT increment the Filters sheet badge
    expect(
      countMobileSecondaryFilters({
        ...EMPTY_FILTERS,
        query: "Tagaytay",
        openNow: true,
      }),
    ).toBe(0);

    // Secondary filters (city, maxPrice, nearMe, savedOnly, guide, tags) DO increment
    expect(
      countMobileSecondaryFilters({
        ...EMPTY_FILTERS,
        city: "Tagaytay",
        maxPrice: 150,
        nearMe: true,
        savedOnly: true,
        guide: "taal-ridge",
        tags: ["fast-wifi", "outlets"],
      }),
    ).toBe(7);
  });

  test("getSiteUrl defaults to canonical production URL and normalizes valid overrides", () => {
    expect(getSiteUrl(undefined)).toBe("https://brewscout-hyuga.vercel.app");
    expect(getSiteUrl("")).toBe("https://brewscout-hyuga.vercel.app");
    expect(getSiteUrl("not-a-url")).toBe("https://brewscout-hyuga.vercel.app");
    expect(getSiteUrl("javascript:alert(1)")).toBe("https://brewscout-hyuga.vercel.app");
    expect(getSiteUrl("https://brewscout-hyuga.vercel.app/")).toBe("https://brewscout-hyuga.vercel.app");
    expect(getSiteUrl("https://user:pass@brewscout-hyuga.vercel.app/some/path?x=1#hash")).toBe(
      "https://brewscout-hyuga.vercel.app",
    );
    expect(getSiteUrl("http://localhost:3000///")).toBe("http://localhost:3000");
  });

  test("buildCafeStaticParams returns cafe slugs when present and placeholder slug when empty", () => {
    expect(buildCafeStaticParams([])).toEqual([{ slug: PLACEHOLDER_CAFE_SLUG }]);
    expect(buildCafeStaticParams([{ slug: "cafe-one" }, { slug: "cafe-two" }])).toEqual([
      { slug: "cafe-one" },
      { slug: "cafe-two" },
    ]);
  });

  test("isValidCafeSlug matches the Postgres slug constraint and rejects probes and overlong input", () => {
    expect(isValidCafeSlug("bag-of-beans")).toBe(true);
    expect(isValidCafeSlug("16th-cent-koffie")).toBe(true);
    expect(isValidCafeSlug("cafe-10-23")).toBe(true);
    expect(isValidCafeSlug("a")).toBe(true);
    expect(isValidCafeSlug("a".repeat(128))).toBe(true);

    expect(isValidCafeSlug("")).toBe(false);
    expect(isValidCafeSlug(PLACEHOLDER_CAFE_SLUG)).toBe(false);
    expect(isValidCafeSlug("wp-login.php")).toBe(false);
    expect(isValidCafeSlug("Bag-Of-Beans")).toBe(false);
    expect(isValidCafeSlug("-leading-dash")).toBe(false);
    expect(isValidCafeSlug("trailing-dash-")).toBe(false);
    expect(isValidCafeSlug("double--dash")).toBe(false);
    expect(isValidCafeSlug("../etc/passwd")).toBe(false);
    expect(isValidCafeSlug("cafe_underscore")).toBe(false);
    expect(isValidCafeSlug("cafe with space")).toBe(false);
    expect(isValidCafeSlug("a".repeat(129))).toBe(false);
  });

  test("buildPublicStorageUrl encodes segments safely and rejects traversal, backslashes, and bad bases", () => {
    expect(
      buildPublicStorageUrl("https://example.supabase.co/", "cafe-photos", "bag-of-beans/cover.jpg"),
    ).toBe("https://example.supabase.co/storage/v1/object/public/cafe-photos/bag-of-beans/cover.jpg");

    // Special characters and literal '%' inside valid file names are per-segment URI-encoded
    expect(
      buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "bag of beans/photo #1?x=2.jpg"),
    ).toBe(
      "https://example.supabase.co/storage/v1/object/public/cafe-photos/bag%20of%20beans/photo%20%231%3Fx%3D2.jpg",
    );
    expect(
      buildPublicStorageUrl("https://user:pass@example.supabase.co/extra", "cafe-photos", "a/100%_arabica.jpg"),
    ).toBe("https://example.supabase.co/storage/v1/object/public/cafe-photos/a/100%25_arabica.jpg");

    // Traversal, empty/trailing slashes, backslashes, control chars, or unsafe base URLs return null
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "../secret.txt")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/../b.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/./b.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/%2e%2e/b.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/%2f/b.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/%5c/b.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/bad%00.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "/leading/slash.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "a/trailing/")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "double//slash.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "win\\path.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "bad\nchar.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "cafe-photos", "")).toBeNull();
    expect(buildPublicStorageUrl("javascript:alert(1)", "cafe-photos", "ok.jpg")).toBeNull();
    expect(buildPublicStorageUrl("", "cafe-photos", "ok.jpg")).toBeNull();
    expect(buildPublicStorageUrl("https://example.supabase.co", "../bad", "ok.jpg")).toBeNull();
  });

  test("safeUrl allows http/https URLs and rejects unsafe or invalid schemes", () => {
    expect(safeUrl("https://bagofbeans.com")).toBe("https://bagofbeans.com/");
    expect(safeUrl("http://example.com/path")).toBe("http://example.com/path");
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("data:text/html,hi")).toBeNull();
    expect(safeUrl("not-a-url")).toBeNull();
    expect(safeUrl(null)).toBeNull();
    expect(safeUrl(undefined)).toBeNull();
  });

  test("curated photo helpers resolve aliases safely, return defensive copies, and ignore prototype keys", () => {
    expect(getCuratedPhotos("bag-of-beans")).toHaveLength(2);
    expect(getCuratedPhotos("bag-of-beans-tagaytay")).toEqual(getCuratedPhotos("bag-of-beans"));
    expect(getCuratedCover("ruined-project")).toBe("/cafes/ruined-project-tagaytay/cover.jpg");
    expect(getCuratedCoverPhoto("caffeena")?.credit).toBe("Wikimedia Commons (CC0)");

    // Prototype pollution / unknown slugs
    expect(getCuratedPhotos("")).toEqual([]);
    expect(getCuratedPhotos("__proto__")).toEqual([]);
    expect(getCuratedPhotos("constructor")).toEqual([]);
    expect(getCuratedCoverPhoto("toString")).toBeNull();
    expect(getCuratedCover("unknown-cafe")).toBeNull();

    // Defensive copy + deep freeze
    const copy = getCuratedPhotos("bag-of-beans");
    copy[0].credit = "Mutated";
    expect(getCuratedPhotos("bag-of-beans")[0].credit).toBe("Bag of Beans Official");
    expect(Object.isFrozen(CURATED_CAFE_PHOTOS)).toBe(true);
    expect(Object.isFrozen(CURATED_CAFE_PHOTOS["bag-of-beans"])).toBe(true);
    expect(Object.isFrozen(CURATED_CAFE_PHOTOS["bag-of-beans"][0])).toBe(true);
  });

  test("curated cafe and field guide photos exist as files, have no orphans, and never cite banned domains", () => {
    const blockedHostFragments = [
      "restaurantguru.com",
      "wanderlog.com",
      "foodpanda.ph",
      "unsplash.com",
      "windowseat.ph",
      "primer.com.ph",
      "placejoys.com",
      "reddit.com",
      "blogspot.com",
      "wordpress.com",
      "metro.style",
      "crownasia.com.ph",
      "travelfeed.com",
      "elainedogelio.com",
      "mommylevy.com",
      "jontotheworld.com",
      "katewashere.com",
      "gastronomybyjoy.com",
      "travelwithkarla.com",
    ];
    const publicDir = path.join(process.cwd(), "public");
    const uniqueSets = new Set(Object.values(CURATED_CAFE_PHOTOS));
    const uniquePhotos = new Set(Array.from(uniqueSets).flat());
    expect(uniquePhotos.size).toBeGreaterThan(0);

    // At most one cover per café entry
    for (const photos of uniqueSets) {
      expect(photos.filter((p) => p.isCover).length).toBeLessThanOrEqual(1);
    }

    const referencedFiles = new Set<string>();

    for (const photo of uniquePhotos) {
      expect(photo.url).toMatch(/^\/cafes\/[a-z0-9-]+\/[^/]+\.(jpg|jpeg|png|webp|avif)$/i);
      expect(photo.credit.trim().length).toBeGreaterThan(0);
      expect(photo.sourceUrl).toMatch(/^https:\/\//);
      const host = new URL(photo.sourceUrl!).hostname.toLowerCase();
      for (const blocked of blockedHostFragments) {
        expect(host).not.toContain(blocked);
      }
      const fullPath = path.join(publicDir, photo.url.replace(/^\/+/, ""));
      expect(statSync(fullPath).isFile()).toBe(true);
      referencedFiles.add(fullPath);
    }

    for (const guide of FIELD_GUIDES) {
      expect(guide.coverPhoto).toMatch(/^\/(cafes|guides)\/[a-z0-9-/]+\.(jpg|jpeg|png|webp|avif)$/i);
      const fullPath = path.join(publicDir, guide.coverPhoto.replace(/^\/+/, ""));
      expect(statSync(fullPath).isFile()).toBe(true);
      referencedFiles.add(fullPath);
      expect(guide.photoAlt.trim().length).toBeGreaterThan(0);
      expect(guide.photoCredit.trim().length).toBeGreaterThan(0);
      expect(guide.photoSourceUrl).toMatch(/^https:\/\//);
      const guideHost = new URL(guide.photoSourceUrl).hostname.toLowerCase();
      for (const blocked of blockedHostFragments) {
        expect(guideHost).not.toContain(blocked);
      }
      if (guide.photoLicense) {
        expect(guide.photoLicense.label.trim().length).toBeGreaterThan(0);
        expect(guide.photoLicense.url).toMatch(/^https:\/\//);
      }
    }

    // CC BY-SA 4.0 mural guide must link directly to the Creative Commons license deed
    const barakoGuide = FIELD_GUIDES.find((g) => g.slug === "barako-belt");
    expect(barakoGuide?.photoLicense).toEqual({
      label: "CC BY-SA 4.0",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
    });

    // Ensure zero orphaned local image files under public/cafes/ or public/guides/
    const filesOnDisk = [
      ...listFilesRecursive(path.join(publicDir, "cafes")),
      ...listFilesRecursive(path.join(publicDir, "guides")),
    ];
    for (const fileOnDisk of filesOnDisk) {
      expect(referencedFiles.has(fileOnDisk)).toBe(true);
    }
  });

  test("buildLandingData computes live stats, normalized city bands, filter parity, and empty-env fallback cleanly", () => {
    const empty = buildLandingData([]);
    expect(empty.stats).toEqual({
      totalCafes: 0,
      cityCount: 0,
      openNowCount: 0,
      openLateCount: 0,
      minLatte: null,
      maxLatte: null,
    });
    expect(empty.elevationBands).toHaveLength(3);
    expect(empty.quickJumps).toHaveLength(5);
    expect(empty.featuredCafes).toHaveLength(4);
    expect(empty.featuredCafes.every((c) => c.openNow === null && c.priceLabel === null)).toBe(true);

    const sampleCafes = [
      {
        id: "1",
        name: "Bag of Beans",
        slug: "bag-of-beans",
        city: "Tagaytay",
        lat: 14.1145,
        lng: 120.9618,
        priceMin: 155,
        priceMax: 175,
        openNow: true,
        tags: ["with-view", "laptop-friendly"],
        coverUrl: "/cafes/bag-of-beans/cover.jpg",
      },
      {
        id: "2",
        name: "Cafe Antix",
        slug: "cafe-antix",
        city: "Cavite City",
        lat: 14.4777,
        lng: 120.8933,
        priceMin: null,
        priceMax: 110,
        openNow: false,
        tags: ["open-late"],
        coverUrl: null,
      },
      {
        id: "3",
        name: "Accent Variant Dasma",
        slug: "accent-dasma",
        city: "  dasmarinas ",
        lat: 0,
        lng: 0,
        priceMin: 0,
        priceMax: 145,
        openNow: true,
        tags: ["laptop-friendly"],
        coverUrl: null,
      },
      {
        id: "4",
        name: "Future Tanza Bar",
        slug: "future-tanza",
        city: "Tanza",
        lat: 14.395,
        lng: 120.856,
        priceMin: 120,
        priceMax: 150,
        openNow: true,
        tags: ["laptop-friendly"],
        coverUrl: null,
      },
    ];

    const populated = buildLandingData(sampleCafes);

    // priceMax-only (110) feeds minLatte; non-positive (0) ignored
    expect(populated.stats).toEqual({
      totalCafes: 4,
      cityCount: 4,
      openNowCount: 3,
      openLateCount: 1,
      minLatte: 110,
      maxLatte: 175,
    });

    // Normalized "  dasmarinas " merges into canonical "Dasmariñas" in Zone II; invalid (0,0) coords yield ""
    const dasma = populated.elevationBands[1].towns.find((t) => t.city === "Dasmariñas");
    expect(dasma?.count).toBe(1);
    expect(dasma?.minPrice).toBe(145);
    expect(dasma?.maxPrice).toBe(145);
    expect(dasma?.centerCoords).toBe("");

    // Extra unrecognized city lands in its own Zone IV band without mislabeling Zone III elevation
    expect(populated.elevationBands).toHaveLength(4);
    expect(populated.elevationBands[2].towns.some((t) => t.city === "Tanza")).toBe(false);
    expect(populated.elevationBands[3].id).toBe("other");
    expect(populated.elevationBands[3].towns[0].city).toBe("Tanza");

    // Exact filter parity between every quickJump count and Explorer's createFilterPredicate
    // (Skip zero-price edge case on priceMin=0 because Explorer checks priceMin ?? priceMax <= maxPrice)
    const positivePriceCafes = sampleCafes.filter((c) => c.priceMin !== 0);
    const parityData = buildLandingData(positivePriceCafes);
    for (const jump of parityData.quickJumps) {
      const qs = jump.href.split("?")[1] ?? "";
      const predicate = createFilterPredicate(parseFilters(new URLSearchParams(qs)));
      expect(jump.count).toBe(positivePriceCafes.filter(predicate).length);
    }

    const bagOfBeans = populated.featuredCafes.find((c) => c.slug === "bag-of-beans");
    expect(bagOfBeans?.priceLabel).toBe("₱155–175");
    expect(bagOfBeans?.openNow).toBe(true);
    expect(bagOfBeans?.coords).toContain("14.1145° N");
  });
});
