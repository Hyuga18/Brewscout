import { test, expect } from "@playwright/test";

test.describe("Mobile Touch & Ergonomics QA Suite", () => {
  test.use({ viewport: { width: 390, height: 844 } }); // iPhone 14 viewport

  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible({ timeout: 10000 });
  });

  test("Filters collapse on mobile so café cards are immediately visible without Map/List overlap", async ({
    page,
  }) => {
    const firstCard = page.locator("li[id^='cafe-']").first();
    const switcher = page.getByRole("button", { name: "Map" });
    const filtersBtn = page.getByRole("button", { name: /^Filters/i });

    await expect(filtersBtn).toBeVisible();
    await expect(firstCard).toBeVisible();

    const cardBox = await firstCard.boundingBox();
    const switcherBox = await switcher.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(switcherBox).not.toBeNull();

    // First card must sit cleanly above the docked Map/List switcher with zero overlap
    expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(switcherBox!.y);

    // Search placeholder should be concise without desktop keyboard shortcut hint
    const searchInput = page.getByRole("searchbox", { name: /search cafés/i });
    const placeholder = await searchInput.getAttribute("placeholder");
    expect(placeholder).toBe("Search cafés, cities, vibes");
  });

  test("Mobile filter sheet opens, applies filters, updates badge count, and closes", async ({
    page,
  }) => {
    const filtersBtn = page.getByRole("button", { name: /^Filters/i });
    await filtersBtn.click();

    const dialog = page.getByRole("dialog", { name: "Filters" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Tagaytay & Silang" }).click();
    await dialog.getByRole("button", { name: "≤ ₱150" }).click();

    const showBtn = dialog.getByRole("button", { name: /^Show \d+ cafés?$/i });
    await showBtn.click();

    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/city=Tagaytay/);
    await expect(page).toHaveURL(/price=150/);
    await expect(filtersBtn).toContainText("2");

    // Active dismiss chips must meet 44px touch target minimum
    const dismissChip = page.getByRole("button", { name: /Remove Tagaytay & Silang filter/i });
    const chipBox = await dismissChip.boundingBox();
    expect(chipBox).not.toBeNull();
    expect(chipBox!.height).toBeGreaterThanOrEqual(44);

    // Reopen sheet: modal sits above header (portaled to body), Reset clears filters + Near me, Escape closes & restores focus
    await filtersBtn.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /Near me/i }).click();
    await dialog.getByRole("button", { name: "Reset" }).click();
    await expect(page).not.toHaveURL(/city=|price=|sort=near/);

    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(filtersBtn).toBeFocused();
  });

  test("Café detail MobileActionBar fits without overflow at 320px and 390px", async ({ page }) => {
    await page.goto("/cafe/2nd-coffee");
    await page.waitForSelector("h1");

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(2);
    }
  });

  test("Mobile view switcher toggles between Map and List view with aria-pressed", async ({
    page,
  }) => {
    const mapToggle = page.getByRole("button", { name: "Map" });
    const listToggle = page.getByRole("button", { name: /List/ });

    await expect(mapToggle).toBeVisible();
    await expect(listToggle).toBeVisible();

    await mapToggle.click();
    await expect(mapToggle).toHaveAttribute("aria-pressed", "true");

    await listToggle.click();
    await expect(listToggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible();
  });

  test("Mobile bottom sheet drag handle exists and has touch-action none", async ({ page }) => {
    const dragHandle = page.locator("button[aria-label*='drawer']");
    await expect(dragHandle.first()).toBeVisible();
    await expect(dragHandle.first()).toHaveAttribute("style", /touch-action:\s*none/);
  });

  test("No accidental horizontal overflow on mobile viewport (390px and 320px)", async ({ page }) => {
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);

    await page.setViewportSize({ width: 320, height: 640 });
    const narrowScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const narrowClientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(narrowScrollWidth).toBeLessThanOrEqual(narrowClientWidth + 2);
  });

  test("Key touch targets meet 44px minimum height requirement", async ({ page }) => {
    const targets = [
      page.locator("li[id^='cafe-'] button[aria-label*='Scoutlist']").first(),
      page.getByRole("button", { name: /open now/i }),
      page.getByRole("button", { name: /^Filters/i }),
      page.getByRole("button", { name: "Map" }),
      page.getByRole("button", { name: /List/ }),
      page.getByRole("link", { name: "About" }),
    ];

    for (const locator of targets) {
      const box = await locator.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });
});
