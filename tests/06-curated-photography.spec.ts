import { expect, type Locator, test } from "@playwright/test";

async function expectImageLoaded(img: Locator) {
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true);
}

test.describe("Curated Photography & Sourcing Suite", () => {
  test("Explorer cards load verified covers cleanly with zero broken images", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible({ timeout: 10000 });

    const totalCards = await page.locator("li[id^='cafe-']").count();
    expect(totalCards).toBeGreaterThan(0);

    const cardImages = page.locator("li[id^='cafe-'] img");
    const imgCount = await cardImages.count();
    expect(imgCount).toBeGreaterThan(0);

    for (let i = 0; i < imgCount; i++) {
      const img = cardImages.nth(i);
      await expectImageLoaded(img);
      const src = await img.getAttribute("src");
      expect(src).toMatch(/^(\/cafes\/|https:\/\/.+\/storage\/v1\/object\/public\/cafe-photos\/)/);
    }
  });

  test("Verified café dossier loads all gallery frames with official attribution credits", async ({ page }) => {
    await page.goto("/cafe/bag-of-beans");
    await expect(page.locator("article h1")).toContainText(/bag of beans/i);

    const galleryImages = page.locator("article figure img");
    const frameCount = await galleryImages.count();
    expect(frameCount).toBeGreaterThanOrEqual(2);

    for (let i = 0; i < frameCount; i++) {
      const img = galleryImages.nth(i);
      await expectImageLoaded(img);
      const src = await img.getAttribute("src");
      expect(src).toMatch(/^\/cafes\/bag-of-beans\//);
    }

    const credits = page.locator("article figcaption");
    expect(await credits.count()).toBe(frameCount);
    for (let i = 0; i < frameCount; i++) {
      const credit = credits.nth(i);
      await credit.scrollIntoViewIfNeeded();
      await expect(credit).toBeVisible();
      await expect(credit).toContainText("Bag of Beans Official");
      await expect(credit.locator("a")).toHaveAttribute("href", "https://bagofbeans.com/");
    }
  });

  test("Café awaiting a verified photo renders the editorial fallback with zero broken images", async ({
    page,
  }) => {
    await page.goto("/cafe/kopakoppi-cafe-tagaytay");
    await expect(page.locator("article h1")).toContainText(/kopakoppi/i);

    await expect(page.locator("article figure img")).toHaveCount(0);
    const fallbackHero = page.locator("article > div").first();
    await expect(fallbackHero).toBeVisible();
    await expect(fallbackHero).toContainText(/kopakoppi/i);
    await expect(fallbackHero.locator("svg")).toHaveCount(1);
  });

  test("Landing page images load cleanly with clickable source and license attributions", async ({ page }) => {
    await page.goto("/");

    const imgs = page.locator("main img");
    const count = await imgs.count();
    expect(count).toBeGreaterThanOrEqual(9); // 1 hero + 4 field guides + 4 featured cafes

    for (let i = 0; i < count; i++) {
      await expectImageLoaded(imgs.nth(i));
    }

    // Hero attribution link and valid heading hierarchy (no skipped h3 inside hero)
    const heroSection = page.locator("main section").first();
    await expect(heroSection.locator("h1")).toBeVisible();
    await expect(heroSection.locator("h3")).toHaveCount(0);
    const heroCreditLink = heroSection.getByRole("link", { name: /Photo: Bag of Beans Official/i });
    await heroCreditLink.scrollIntoViewIfNeeded();
    await expect(heroCreditLink).toBeVisible();
    await expect(heroCreditLink).toHaveAttribute("href", "https://bagofbeans.com/");

    // Field guide attributions, including direct CC BY-SA 4.0 license link
    const guideCaptions = page.locator("#guides article figcaption");
    await expect(guideCaptions).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const caption = guideCaptions.nth(i);
      await caption.scrollIntoViewIfNeeded();
      await expect(caption).toBeVisible();
      await expect(caption.locator("a").first()).toHaveAttribute("href", /^https:\/\//);
    }
    const ccLicenseLink = page.locator("#guides").getByRole("link", { name: "CC BY-SA 4.0" });
    await ccLicenseLink.scrollIntoViewIfNeeded();
    await expect(ccLicenseLink).toBeVisible();
    await expect(ccLicenseLink).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");

    // Featured verified cafes section renders both café links and external photo credit links
    const featuredSection = page.locator("main section", { hasText: "Featured verified cafés." });
    const featuredCards = featuredSection.locator("article");
    await expect(featuredCards).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const card = featuredCards.nth(i);
      await card.scrollIntoViewIfNeeded();
      await expect(card.locator("a[href^='/cafe/']")).toHaveCount(1);
      const creditLink = card.locator("a[href^='https://']");
      await expect(creditLink).toHaveCount(1);
      await expect(creditLink).toBeVisible();
    }
  });
});
