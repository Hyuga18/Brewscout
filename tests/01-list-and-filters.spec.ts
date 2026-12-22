import { expect, type Page, test } from "@playwright/test";

const rows = (page: Page) => page.locator("#cafes > li:visible");
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test.describe("The café list", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(rows(page).first()).toBeVisible();
  });

  test("starts with every café and says how many are open", async ({ page }) => {
    await expect(rows(page)).toHaveCount(50);
    await expect(heading(page)).toHaveText(/^50 cafés in Cavite, (\d+|none|all) open now$/);
  });

  test("the server already sends the whole list", async ({ request }) => {
    const html = await (await request.get("/")).text();
    expect(html.match(/href="\/cafe\/[a-z0-9-]+"/g)?.length).toBeGreaterThanOrEqual(50);
  });

  test("search finds a name, and a town with or without the ñ", async ({ page }) => {
    const search = page.getByRole("searchbox");
    await search.fill("koffie");
    await expect(rows(page)).toHaveCount(1);
    await expect(page).toHaveURL(/q=koffie/);

    await search.fill("Dasmarinas");
    await expect(page).toHaveURL(/q=Dasmarinas/);
    await expect(rows(page).nth(1)).toBeVisible(); // the list redraws just after the address changes
    const plain = await rows(page).count();
    await search.fill("Dasmariñas");
    await expect(page).toHaveURL(/q=Dasmari%C3%B1as/);
    await expect(rows(page)).toHaveCount(plain);
  });

  test("a chip pressed while the search is still settling keeps both", async ({ page }) => {
    await page.getByRole("searchbox").fill("cafe");
    await chip(page, "Work").click();
    await expect(page).toHaveURL(/q=cafe/);
    await expect(page).toHaveURL(/work=1/);
  });

  test("chips narrow the list, change the heading and survive a reload", async ({ page }) => {
    await chip(page, "Work").click();
    await expect(chip(page, "Work")).toHaveAttribute("aria-pressed", "true");
    await expect(heading(page)).toHaveText(/cafés for work in Cavite/);
    const count = await rows(page).count();
    expect(count).toBeLessThan(50);
    await page.reload();
    await expect(chip(page, "Work")).toHaveAttribute("aria-pressed", "true");
    await expect(rows(page)).toHaveCount(count);
  });

  test("picking an area shows only that area", async ({ page }) => {
    await page.getByRole("combobox", { name: "Area" }).selectOption("Tagaytay");
    await expect(page).toHaveURL(/city=Tagaytay/);
    await expect(heading(page)).toHaveText(/in Tagaytay/);
    for (const text of await rows(page).allInnerTexts()) expect(text).toContain("Tagaytay");
  });

  test("an empty result offers a way out", async ({ page }) => {
    await page.getByRole("searchbox").fill("no café has this name");
    await expect(heading(page)).toHaveText("Nothing fits all of that");
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(rows(page)).toHaveCount(50);
    await expect(page.getByRole("searchbox")).toHaveValue("");
  });

  test("saving a café puts it under Saved, also after a reload", async ({ page }) => {
    const save = rows(page).nth(2).getByRole("button", { name: /^Save / });
    const name = await save.getAttribute("aria-label");
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await chip(page, "Saved").click();
    await expect(rows(page)).toHaveCount(1);
    await expect(page.getByRole("button", { name: name!, exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("open now follows the visitor's clock, not the cached server value", async ({ page }) => {
    const openAt = async (iso: string) => {
      await page.clock.setFixedTime(new Date(iso));
      await page.goto("/?open=1");
      await expect(chip(page, "Open now")).toHaveAttribute("aria-pressed", "true");
      await expect(heading(page)).toHaveText(/open now/);
      return rows(page).count();
    };
    const noon = await openAt("2026-11-11T12:00:00+08:00");
    const beforeDawn = await openAt("2026-11-11T03:30:00+08:00");
    expect(noon).toBeGreaterThan(beforeDawn);
  });
});

test.describe("Near me", () => {
  test.use({ geolocation: { latitude: 14.115, longitude: 120.96 }, permissions: ["geolocation"] });

  test("sorts the open cafés by distance and shows it", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-11-11T12:00:00+08:00"));
    await page.goto("/?open=1");
    await chip(page, "Near me").click();
    await expect(page).toHaveURL(/sort=near/);
    await expect(rows(page).first()).toContainText(/ · [\d.]+ k?m/);
    const meters = (await rows(page).allInnerTexts()).map((text) => {
      const [, n, unit] = text.match(/ · ([\d.]+) (m|km)\n/)!;
      return Number(n) * (unit === "km" ? 1000 : 1);
    });
    expect(meters).toEqual([...meters].sort((a, b) => a - b));
    await expect(page.locator(".visitor")).toBeAttached();
  });
});

test("Near me says so when location is refused", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_, fail) => fail?.({ code: 1 } as GeolocationPositionError);
  });
  await page.goto("/?sort=near");
  await expect(page.getByText("We can't see your location, so this is sorted A to Z.")).toBeVisible();
  await expect(rows(page)).toHaveCount(50);
});

test.describe("Links from before the redesign", () => {
  test("/explore moves to the home page with its filters", async ({ page, request }) => {
    const response = await request.get("/explore?city=Tagaytay", { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    await page.goto("/explore?city=Tagaytay&price=150&open=1");
    await expect(page).toHaveURL(/\/\?city=Tagaytay&price=150&open=1$/);
    await expect(chip(page, "Latte ₱150 or less")).toHaveAttribute("aria-pressed", "true");
  });

  test("a tag without its own chip still shows, and can be turned off", async ({ page }) => {
    await page.goto("/?tags=quiet&city=Tagaytay,Silang");
    await expect(heading(page)).toHaveText(/in Tagaytay, Silang/);
    await chip(page, "Quiet").click();
    await expect(page).toHaveURL(/\/\?city=Tagaytay%2CSilang$/);
    await expect(chip(page, "Quiet")).toHaveCount(0);
  });
});
