import { expect, type Page, test } from "@playwright/test";

const pins = (page: Page) => page.locator(".pin:visible");

/** On a phone the map starts as a strip above the list. */
async function openFullMap(page: Page) {
  const button = page.getByRole("button", { name: "Map", exact: true });
  if (await button.isVisible()) await button.click();
}

/** A price tag that nothing covers. */
async function clearTag(page: Page) {
  const find = () =>
    page.evaluate(() => {
      for (const pin of document.querySelectorAll<HTMLElement>('.pin[data-mode="tag"]:not([hidden])')) {
        const { x, y, width, height } = pin.getBoundingClientRect();
        if (pin.contains(document.elementFromPoint(x + width / 2, y + height / 2))) return pin.dataset.slug;
      }
    });
  await expect.poll(find).toBeTruthy();
  await page.waitForTimeout(600); // let the camera settle
  return (await find())!;
}

test.describe("The map", () => {
  test("shows a pin for every café in the list, and follows the filters", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    await expect(pins(page)).toHaveCount(50);
    await page.getByRole("button", { name: "View", exact: true }).click();
    await expect(page.locator("#cafes > li:visible")).not.toHaveCount(50);
    await expect(pins(page)).toHaveCount(await page.locator("#cafes > li:visible").count());
  });

  test("price tags never overlap: crowded ones become dots", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('.pin[data-mode="dot"]').first()).toBeAttached();
    await page.waitForTimeout(600);
    const overlaps = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.pin[data-mode="tag"]:not([hidden]) span')].map((el) =>
        el.getBoundingClientRect(),
      );
      return boxes.flatMap((a, i) =>
        boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
      ).length;
    });
    expect(overlaps).toBe(0);
  });

  test("tapping a pin shows the café, which opens its page while the map stays", async ({ page }) => {
    await page.goto("/");
    await openFullMap(page);
    const slug = await clearTag(page);
    await page.evaluate(() => Object.assign(document.querySelector(".maplibregl-canvas")!, { marked: true }));
    await page.locator(`.pin[data-slug="${slug}"]`).click();
    const peek = page.getByTestId("peek");
    await expect(peek).toBeVisible();
    await expect(page.locator(`.pin[data-slug="${slug}"]`)).toHaveAttribute("data-selected", "true");
    await peek.getByRole("link").click();
    await expect(page).toHaveURL(`/cafe/${slug}`);
    await expect(peek).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(pins(page)).toHaveCount(4); // this café and the three closest
    expect(await page.evaluate(() => "marked" in document.querySelector(".maplibregl-canvas")!)).toBe(true);
  });

  test("pins appear even when the map tiles never arrive", async ({ page }) => {
    await page.route(/tiles\.openfreemap\.org/, () => {});
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(pins(page)).toHaveCount(50);
  });

  test("a browser without WebGL says so and keeps the list", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto("/");
    await expect(page.getByText("The map could not load. Every café is in the list.")).toBeVisible();
    await expect(page.locator("#cafes > li:visible")).toHaveCount(50);
  });
});
