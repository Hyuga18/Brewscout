import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { countMobileSecondaryFilters, type Filters } from "@/components/filters";
import {
  CURATED_CAFE_PHOTOS,
  getCuratedCover,
  getCuratedCoverPhoto,
  getCuratedPhotos,
} from "@/lib/cafe-photos";
import { buildCafeStaticParams, PLACEHOLDER_CAFE_SLUG } from "@/lib/dossier";
import { FIELD_GUIDES } from "@/lib/field-guides";
import { cafesToGeoJson, formatCoords, isValidCoordinates } from "@/lib/geo";
import { getSiteUrl, safeUrl } from "@/lib/site";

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
});
