import { expect, test } from "@playwright/test";

test.describe("Dossier Navigation Suite (Option 3)", () => {
  test("Dossier page renders multi-app navigation choices and copy address", async ({ page, context }) => {
    // Grant clipboard permissions (Chromium only, ignore on WebKit)
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});

    await page.goto("/cafe/kopakoppi-cafe-tagaytay");
    await page.waitForSelector("h1");

    // Driving navigation heading
    await expect(page.locator("text=Driving Navigation")).toBeVisible();

    // Compact interactive mini-map renders inside Getting There
    const miniMap = page.locator("div[aria-label^='Map showing location of']");
    await expect(miniMap).toBeVisible();
    await expect(miniMap.locator(".maplibregl-canvas")).toBeVisible({ timeout: 15000 });

    // Check Google Maps link
    const googleLink = page.locator("a[aria-label*='Google Maps']");
    await expect(googleLink).toBeVisible();
    const googleHref = await googleLink.getAttribute("href");
    expect(googleHref).toContain("google.com/maps/dir");

    // Check Waze link
    const wazeLink = page.locator("a[aria-label*='Waze']");
    await expect(wazeLink).toBeVisible();
    const wazeHref = await wazeLink.getAttribute("href");
    expect(wazeHref).toContain("waze.com/ul");

    // Check Apple Maps link
    const appleLink = page.locator("a[aria-label*='Apple Maps']");
    await expect(appleLink).toBeVisible();
    const appleHref = await appleLink.getAttribute("href");
    expect(appleHref).toContain("maps.apple.com");

    // Check Copy Address Button
    const copyBtn = page.getByRole("button", { name: /copy street address/i });
    await expect(copyBtn).toBeVisible();
    await copyBtn.click();

    // After click, should show copied feedback
    await expect(page.locator("text=Address copied to clipboard!")).toBeVisible();
  });

  test("Cafés without street address omit filler text and display city + coordinates", async ({
    page,
  }) => {
    await page.goto("/cafe/16th-cent-koffie");
    await page.waitForSelector("h1");

    await expect(page.locator("text=Verified GPS coordinates available")).toHaveCount(0);
    await expect(page.locator("text=Tagaytay, Cavite").first()).toBeVisible();
    await expect(page.locator("text=/\\d+\\.\\d{4}° N, \\d+\\.\\d{4}° E/")).toBeVisible();
  });

  test("Dossier page does not prompt for geolocation unless permission is already granted", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __geoCalls?: number; __permQueries?: string[] };
      w.__geoCalls = 0;
      w.__permQueries = [];
      Object.defineProperty(navigator, "permissions", {
        configurable: true,
        value: {
          query: (desc: PermissionDescriptor) => {
            w.__permQueries?.push(desc.name);
            return Promise.resolve({ state: "prompt" });
          },
        },
      });
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: {
          getCurrentPosition: () => {
            w.__geoCalls = (w.__geoCalls ?? 0) + 1;
          },
        },
      });
    });

    await page.goto("/cafe/bag-of-beans");
    await expect(page.locator("text=Driving Navigation")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __permQueries?: string[] }).__permQueries ?? [],
        ),
      )
      .toContain("geolocation");

    const callsWhenPrompt = await page.evaluate(async () => {
      await Promise.resolve();
      return (window as unknown as { __geoCalls?: number }).__geoCalls ?? 0;
    });
    expect(callsWhenPrompt).toBe(0);
    await expect(page.locator("text=from your location")).toHaveCount(0);
  });

  test("Dossier page estimates distance automatically when geolocation is already granted", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __geoCalls?: number };
      w.__geoCalls = 0;
      Object.defineProperty(navigator, "permissions", {
        configurable: true,
        value: {
          query: () => Promise.resolve({ state: "granted" }),
        },
      });
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: {
          getCurrentPosition: (success: PositionCallback) => {
            w.__geoCalls = (w.__geoCalls ?? 0) + 1;
            success({
              coords: {
                latitude: 14.115,
                longitude: 120.96,
                accuracy: 25,
                altitude: null,
                altitudeAccuracy: null,
                heading: null,
                speed: null,
                toJSON() {
                  return this;
                },
              },
              timestamp: Date.now(),
              toJSON() {
                return this;
              },
            });
          },
        },
      });
    });

    await page.goto("/cafe/bag-of-beans");
    await expect(page.locator("text=from your location")).toBeVisible({ timeout: 5000 });
    const callsWhenGranted = await page.evaluate(
      () => (window as unknown as { __geoCalls?: number }).__geoCalls ?? 0,
    );
    expect(callsWhenGranted).toBe(1);
  });

  test("robots.txt and sitemap.xml advertise canonical production URL", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("https://brewscout-hyuga.vercel.app/sitemap.xml");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("https://brewscout-hyuga.vercel.app/explore");
  });
});
