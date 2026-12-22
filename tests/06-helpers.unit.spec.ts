import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { CURATED_CAFE_PHOTOS, getCuratedPhotos } from "@/lib/cafe-photos";
import { buildCafeStaticParams, isValidCafeSlug, PLACEHOLDER_CAFE_SLUG } from "@/lib/slug";
import { isValidCoordinates } from "@/lib/geo";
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

test.describe("Geo, site address, slug and photo helpers", () => {
  test("isValidCoordinates rejects Null Island, NaN, and out-of-range coordinates", () => {
    expect(isValidCoordinates(14.1153, 120.9621)).toBe(true);
    expect(isValidCoordinates(0, 0)).toBe(false);
    expect(isValidCoordinates(Number.NaN, 120.9)).toBe(false);
    expect(isValidCoordinates(91, 120.9)).toBe(false);
    expect(isValidCoordinates(14.1, 181)).toBe(false);
  });

  test("getSiteUrl defaults to canonical production URL and normalizes valid overrides", () => {
    expect(getSiteUrl(undefined)).toBe("https://brewscout-peach.vercel.app");
    expect(getSiteUrl("")).toBe("https://brewscout-peach.vercel.app");
    expect(getSiteUrl("not-a-url")).toBe("https://brewscout-peach.vercel.app");
    expect(getSiteUrl("javascript:alert(1)")).toBe("https://brewscout-peach.vercel.app");
    expect(getSiteUrl("https://brewscout-peach.vercel.app/")).toBe("https://brewscout-peach.vercel.app");
    expect(getSiteUrl("https://user:pass@brewscout-peach.vercel.app/some/path?x=1#hash")).toBe(
      "https://brewscout-peach.vercel.app",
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
    expect(getCuratedPhotos("ruined-project")[0].url).toBe("/cafes/ruined-project-tagaytay/cover.jpg");
    expect(getCuratedPhotos("caffeena")[0].credit).toBe("Wikimedia Commons (CC0)");

    // Prototype pollution / unknown slugs
    expect(getCuratedPhotos("")).toEqual([]);
    expect(getCuratedPhotos("__proto__")).toEqual([]);
    expect(getCuratedPhotos("constructor")).toEqual([]);
    expect(getCuratedPhotos("toString")).toEqual([]);
    expect(getCuratedPhotos("unknown-cafe")).toEqual([]);

    // Defensive copy + deep freeze
    const copy = getCuratedPhotos("bag-of-beans");
    copy[0].credit = "Mutated";
    expect(getCuratedPhotos("bag-of-beans")[0].credit).toBe("Bag of Beans Official");
    expect(Object.isFrozen(CURATED_CAFE_PHOTOS)).toBe(true);
    expect(Object.isFrozen(CURATED_CAFE_PHOTOS["bag-of-beans"])).toBe(true);
    expect(Object.isFrozen(CURATED_CAFE_PHOTOS["bag-of-beans"][0])).toBe(true);
  });

  test("curated café photos exist as files, have no orphans, and never cite banned domains", () => {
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

    // Ensure zero orphaned local image files under public/cafes/
    const filesOnDisk = listFilesRecursive(path.join(publicDir, "cafes"));
    for (const fileOnDisk of filesOnDisk) {
      expect(referencedFiles.has(fileOnDisk)).toBe(true);
    }
  });

});
