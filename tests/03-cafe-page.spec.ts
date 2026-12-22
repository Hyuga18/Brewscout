import { expect, test } from "@playwright/test";

test.describe("Café page", () => {
  test("puts price and opening hours first, and says where the details came from", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-11-11T12:00:00+08:00"));
    await page.goto("/cafe/kopakoppi-cafe-tagaytay");
    const article = page.getByRole("article");
    await expect(article.getByRole("heading", { level: 1 })).toHaveText(/kopakoppi/i);
    await expect(article.getByText("Open 24 hours", { exact: true })).toBeVisible();
    await expect(article.getByText("Typical latte", { exact: true })).toBeVisible();
    await expect(article).toContainText(/came from the web, last checked [A-Z][a-z]{2} \d{1,2}, 20\d\d/);
    await expect(article).toContainText("We haven't visited yet");
    await expect(article.getByRole("listitem")).toHaveCount(3);
    await expect(article.getByRole("listitem").first()).toContainText(/\d k?m away/);
  });

  test("links out safely to directions and the café's own pages", async ({ page }) => {
    await page.goto("/cafe/kopakoppi-cafe-tagaytay");
    await expect(page.getByRole("link", { name: /^Directions/ })).toHaveAttribute(
      "href",
      /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=14\.\d+,120\.\d+$/,
    );
    await expect(page.getByRole("link", { name: /^Facebook/ })).toHaveAttribute(
      "href",
      "https://facebook.com/kopakoppicafe",
    );
    await expect(page.getByRole("link", { name: /^Instagram/ })).toHaveAttribute(
      "href",
      "https://instagram.com/kopakoppicafe",
    );
    for (const link of await page.locator('a[target="_blank"]').all()) {
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
  });

  test("photos load and credit their source", async ({ page }) => {
    await page.goto("/cafe/bag-of-beans");
    const figures = page.getByRole("figure");
    await expect(figures).toHaveCount(2);
    for (const figure of await figures.all()) {
      await figure.scrollIntoViewIfNeeded();
      const img = figure.getByRole("img");
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      await expect(figure.getByRole("link")).toHaveAttribute("href", "https://bagofbeans.com/");
    }
  });

  test("going back returns to the same filters and the same row", async ({ page }) => {
    await page.goto("/?tags=with-view");
    const row = page.locator("#cafes li:visible a").nth(4);
    const href = await row.getAttribute("href");
    await row.click();
    await expect(page).toHaveURL(href!);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.getByRole("link", { name: "← All cafés" }).click();
    await expect(page).toHaveURL("/?tags=with-view");
    await expect(page.locator(`#cafes a[href="${href}"]`)).toBeFocused();
    await expect(page.locator(`#cafes a[href="${href}"]`)).toBeInViewport();
  });

  for (const slug of ["not-a-real-cafe", "__placeholder__", "wp-login.php"]) {
    test(`an unknown address (${slug}) says the café was not found`, async ({ page }) => {
      await page.goto(`/cafe/${slug}`);
      await expect(page.getByRole("heading", { name: "Café not found" })).toBeVisible();
      await page.getByRole("link", { name: "See all cafés" }).click();
      await expect(page.locator("#cafes > li:visible")).toHaveCount(50);
    });
  }
});
