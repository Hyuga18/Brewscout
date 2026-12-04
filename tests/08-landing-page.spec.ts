import { expect, test } from "@playwright/test";

test.describe("Landing Page & Cavite Coffee Gazetteer Suite", () => {
  test("Landing page renders Gazetteer masthead, live map canvas, and honest live ledger", async ({
    page,
  }) => {
    await page.goto("/");

    const headline = page.locator("h1");
    await expect(headline).toBeVisible();
    await expect(headline).toContainText(/cavite/i);

    // Live interactive MapLibre canvas mounts inside hero
    const mapRegion = page.getByRole("region", {
      name: /Interactive map of verified Cavite specialty cafés/i,
    });
    await expect(mapRegion).toBeVisible();
    await expect(mapRegion.locator("canvas")).toBeVisible({ timeout: 10000 });
    await expect(mapRegion.locator(".brewscout-marker").first()).toBeVisible({ timeout: 10000 });

    // Integrated Live Directory Ledger displays accurate live figures (50 cafes, 9 cities)
    const ledger = page.getByLabel("Live Cavite directory telemetry");
    await expect(ledger).toBeVisible();
    await expect(ledger).toContainText("50");
    await expect(ledger).toContainText("9");
    await expect(ledger).toContainText("Independent cafés");
    await expect(ledger).toContainText("Cavite cities");
    await expect(ledger).toContainText("Latte range");
    await expect(ledger).toContainText("Open right now");
  });

  test("Primary CTA and quick-jump filter links open pre-filtered Explorer views", async ({
    page,
  }) => {
    await page.goto("/");

    const explorerCta = page.getByRole("link", { name: /Open Explorer Map/i }).first();
    await expect(explorerCta).toBeVisible();
    await explorerCta.click();

    await page.waitForURL("**/explore");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible({ timeout: 10000 });

    // Quick-jump filter from hero
    await page.goto("/");
    const quickNav = page.getByRole("navigation", { name: "Quick map filter jumps" });
    await expect(quickNav.locator("a")).toHaveCount(5);
    await quickNav.getByRole("link", { name: /Tagaytay/i }).click();
    await page.waitForURL("**/explore?city=Tagaytay");
    const cards = page.locator("li[id^='cafe-']");
    await expect(cards.first()).toBeVisible({ timeout: 10000 });
    expect(await cards.count()).toBeLessThan(50);
  });

  test("Coast-to-Ridge 9-town index lists all three elevation zones and links into Explorer", async ({
    page,
  }) => {
    await page.goto("/");

    const townSection = page.locator("section[aria-labelledby='town-index-heading']");
    await townSection.scrollIntoViewIfNeeded();
    await expect(townSection).toContainText("Coastal Lowlands");
    await expect(townSection).toContainText("Midland Corridor");
    await expect(townSection).toContainText("Coffee Uplands & Taal Ridge");
    await expect(townSection.locator("ul a[href^='/explore?city=']")).toHaveCount(9);

    await townSection.getByRole("link", { name: /Silang/i }).click();
    await page.waitForURL("**/explore?city=Silang");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible({ timeout: 10000 });
  });

  test("Curated Field Guides showcase all 4 routes and link to pre-filtered Explorer", async ({
    page,
  }) => {
    await page.goto("/");

    const guides = page.locator("#guides");
    await guides.scrollIntoViewIfNeeded();
    await expect(guides).toContainText("Taal Ridge & Sunsets");
    await expect(guides).toContainText("Secret Garden Sanctuaries");
    await expect(guides).toContainText("Kapeng Barako Heritage");
    await expect(guides).toContainText("Late-Night & 24/7 Nooks");

    const taalCard = guides.locator("article", { hasText: "Taal Ridge & Sunsets" });
    const taalRouteBtn = taalCard.getByRole("link", { name: /Open route/i });
    await expect(taalRouteBtn).toBeVisible();
    await taalRouteBtn.click();

    await page.waitForURL("**/explore?guide=taal-ridge");
    await expect(page.locator("text=/on Taal Ridge & Sunsets/i")).toBeVisible();
    const cards = page.locator("li[id^='cafe-']");
    expect(await cards.count()).toBeGreaterThan(0);
    expect(await cards.count()).toBeLessThan(50);
  });

  test("Clicking a price pin on the hero map opens a café popup linking to its dossier", async ({
    page,
  }) => {
    await page.goto("/");

    const mapRegion = page.getByRole("region", {
      name: /Interactive map of verified Cavite specialty cafés/i,
    });
    const cafePin = mapRegion.locator(".brewscout-cafe-marker").first();
    await expect(cafePin).toBeVisible({ timeout: 10000 });
    await cafePin.click();

    const dossierLink = mapRegion.getByRole("link", { name: /Open dossier/i });
    await expect(dossierLink).toBeVisible({ timeout: 5000 });
    const href = await dossierLink.getAttribute("href");
    expect(href).toMatch(/^\/cafe\/[a-z0-9-]+$/);

    await dossierLink.click();
    await page.waitForURL("**/cafe/**");
    await expect(page.locator("article h1")).toBeVisible();
  });

  test("Landing header and layout have zero horizontal overflow at 390px and 320px", async ({
    page,
  }) => {
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      const headerBox = await page.locator("header").boundingBox();
      expect(headerBox).not.toBeNull();
      expect(headerBox!.height).toBeLessThanOrEqual(64);
    }
  });
});
