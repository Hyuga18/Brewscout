import { expect, test } from "@playwright/test";
import { countMobileSecondaryFilters, type Filters } from "@/components/filters";
import { buildCafeStaticParams, PLACEHOLDER_CAFE_SLUG } from "@/lib/dossier";
import { cafesToGeoJson, formatCoords, isValidCoordinates } from "@/lib/geo";
import { getSiteUrl } from "@/lib/site";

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

test.describe("Geo, Cluster GeoJSON, Site URL & Mobile Filter Counter Unit Tests", () => {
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
});
