import { test, expect, type Page } from "@playwright/test";

async function representedCafeCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const markers = document.querySelectorAll<HTMLElement>(".brewscout-marker[data-marker-type]");
    let total = 0;
    markers.forEach((el) => {
      if (el.dataset.markerType === "cluster") {
        total += Number(el.dataset.clusterCount || 0);
      } else if (el.dataset.markerType === "cafe") {
        total += 1;
      }
    });
    return total;
  });
}

test.describe("Spatial & MapLibre WebGL QA Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible({ timeout: 10000 });
  });

  test("Map canvas initializes and mounts properly", async ({ page }) => {
    const mapContainer = page.locator("div[aria-label='Map of cafés']");
    await expect(mapContainer).toBeVisible();

    const canvas = page.locator(".maplibregl-canvas");
    await expect(canvas).toBeVisible({ timeout: 10000 });
  });

  test("Map clusters dense cafés and reflects filtered café totals", async ({ page }) => {
    const markers = page.locator(".brewscout-marker[data-marker-type]");
    await expect(markers.first()).toBeAttached({ timeout: 20000 });

    // Wait for cluster/pin reconciliation to finish
    await expect
      .poll(async () => representedCafeCount(page), { timeout: 15000 })
      .toBeGreaterThan(0);
    const initialRepresented = await representedCafeCount(page);

    // At Cavite-wide zoom, dense pins should collapse into fewer DOM markers than total cafés
    const domMarkerCount = await markers.count();
    expect(domMarkerCount).toBeLessThan(50);

    // Apply a filter that narrows down cafés
    const filtersBtn = page.getByRole("button", { name: /^Filters/i });
    if (await filtersBtn.isVisible()) {
      await filtersBtn.click();
    }
    const pill = page.getByRole("button", { name: "Tagaytay & Silang" });
    await pill.click();
    const showBtn = page.getByRole("button", { name: /^Show \d+ cafés?$/i });
    if (await showBtn.isVisible()) {
      await showBtn.click();
    }

    await expect
      .poll(async () => representedCafeCount(page), { timeout: 10000 })
      .toBeLessThan(initialRepresented);
  });

  test("Clicking a cluster expands it, and clicking a café marker opens, closes, and re-opens popup", async ({
    page,
  }) => {
    // On mobile viewports, switch to map view and wait for the sheet collapse transition to settle
    const mapSwitcher = page.getByRole("button", { name: "Map" });
    if (await mapSwitcher.isVisible()) {
      await mapSwitcher.click();
      await expect(mapSwitcher).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(
          async () =>
            page.locator("#cafe-directory-feed").evaluate((el) => el.getBoundingClientRect().height),
          { timeout: 5000 },
        )
        .toBeLessThanOrEqual(160);
    }

    const anyMarker = page.locator(".brewscout-marker[data-marker-type]");
    await expect(anyMarker.first()).toBeAttached({ timeout: 20000 });

    // Require an unobstructed cluster on Cavite-wide load, click it, and verify expansion updates markers
    let clickableClusterAria: string | null = null;
    await expect
      .poll(
        async () => {
          clickableClusterAria = await page.evaluate(() => {
            const sheet = document.getElementById("cafe-directory-feed");
            const isMobile = window.innerWidth < 1024;
            const maxY = isMobile && sheet ? sheet.getBoundingClientRect().top - 8 : window.innerHeight - 16;
            const mapRect = document.querySelector("div[aria-label='Map of cafés']")?.getBoundingClientRect();
            const minX = (mapRect?.left ?? 0) + 12;
            const maxX = (mapRect?.right ?? window.innerWidth) - 12;
            const minY = (mapRect?.top ?? 56) + 12;

            for (const el of document.querySelectorAll<HTMLElement>(".brewscout-cluster-marker")) {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.height > 0 && r.left >= minX && r.right <= maxX && r.top >= minY && r.bottom <= maxY) {
                return el.getAttribute("aria-label");
              }
            }
            return null;
          });
          return clickableClusterAria;
        },
        { timeout: 15000 },
      )
      .not.toBeNull();

    const clusterSnapshotBefore = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".brewscout-marker[data-marker-type]")]
        .map((el) => el.getAttribute("aria-label") ?? "")
        .sort()
        .join("|"),
    );

    const cluster = page.locator(`.brewscout-cluster-marker[aria-label="${clickableClusterAria}"]`).first();
    await cluster.click();

    await expect
      .poll(
        async () =>
          page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>(".brewscout-marker[data-marker-type]")]
              .map((el) => el.getAttribute("aria-label") ?? "")
              .sort()
              .join("|"),
          ),
        { timeout: 10000 },
      )
      .not.toBe(clusterSnapshotBefore);

    // Find an individual café marker positioned inside the unobstructed map area
    let clickableCafeId: string | null = null;
    await expect
      .poll(
        async () => {
          clickableCafeId = await page.evaluate(() => {
            const sheet = document.getElementById("cafe-directory-feed");
            const isMobile = window.innerWidth < 1024;
            const maxY = isMobile && sheet ? sheet.getBoundingClientRect().top - 8 : window.innerHeight - 16;
            const mapRect = document.querySelector("div[aria-label='Map of cafés']")?.getBoundingClientRect();
            const minX = (mapRect?.left ?? 0) + 12;
            const maxX = (mapRect?.right ?? window.innerWidth) - 12;
            const minY = (mapRect?.top ?? 56) + 12;

            for (const el of document.querySelectorAll<HTMLElement>(".brewscout-cafe-marker")) {
              const r = el.getBoundingClientRect();
              if (
                r.width > 0 &&
                r.height > 0 &&
                r.left >= minX &&
                r.right <= maxX &&
                r.top >= minY &&
                r.bottom <= maxY
              ) {
                return el.dataset.cafeId ?? null;
              }
            }
            return null;
          });
          return clickableCafeId;
        },
        { timeout: 15000 },
      )
      .not.toBeNull();

    const cafeMarker = page.locator(`.brewscout-cafe-marker[data-cafe-id="${clickableCafeId}"]`);
    await cafeMarker.click();

    const popup = page.locator(".maplibregl-popup");
    await expect(popup).toBeVisible({ timeout: 10000 });
    await expect(popup.locator("a[href*='/cafe/']")).toBeVisible();

    const closeBtn = page.locator(".maplibregl-popup-close-button");
    await closeBtn.click();
    await expect(popup).not.toBeVisible();

    // Re-click the same café marker
    await cafeMarker.click();
    await expect(popup).toBeVisible({ timeout: 5000 });
  });

  test("Selecting a card unclusters and highlights corresponding map pin with marker-selected", async ({
    page,
  }) => {
    await expect(page.locator(".brewscout-marker[data-marker-type]").first()).toBeAttached({
      timeout: 20000,
    });

    const firstCard = page.locator("li[id^='cafe-']").first();
    await firstCard.click({ position: { x: 8, y: 8 } });

    const selectedPin = page.locator(".marker-selected");
    await expect(selectedPin.first()).toBeAttached({ timeout: 10000 });
  });
});
