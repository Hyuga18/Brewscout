import { expect, test } from "@playwright/test";

const PAGES = ["/", "/cafe/bag-of-beans", "/about"];

test("everything on the list works from the keyboard", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari only tabs to links when the visitor turns that on");
  await page.goto("/");
  await expect(page.locator("#cafes > li:visible").first()).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the cafés" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.locator("#cafes li:visible a").first()).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.locator("#cafes li:visible button").first()).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cafe\//);
});

for (const path of PAGES) {
  test(`${path} fits narrow phones and keeps targets big enough`, async ({ page }) => {
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra).toBeLessThanOrEqual(0);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("main a, main button, main input, main select, button.fixed")]
          .filter((el) => el.offsetParent && !el.closest("figcaption, p") && !el.classList.contains("sr-only"))
          .map((el) => ({ name: el.textContent || el.ariaLabel, height: el.getBoundingClientRect().height }))
          .filter(({ height }) => height < 44),
      );
      expect(small).toEqual([]);
    }
  });
}

test("on a phone the map can fill the screen and hand back to the list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  const map = page.getByRole("region", { name: /^Map of cafés/ });
  await expect(map).toHaveCSS("height", /^296\.\d+px$/); // 38% of the screen
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect(map).toHaveCSS("height", "780px");
  await expect(page.locator("#cafes")).toBeHidden();
  await page.getByRole("button", { name: "List", exact: true }).click();
  await expect(page.locator("#cafes")).toBeVisible();
});

test("no page claims a café was checked in person", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const cafes = [...sitemap.matchAll(/<loc>[^<]*(\/cafe\/[^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(cafes.length).toBeGreaterThan(1);
  for (const path of ["/", "/about", "/manifest.webmanifest", ...cafes]) {
    const html = await (await request.get(path)).text();
    expect(html).not.toMatch(/verified|on-site|hand-picked|hand-checked|gazetteer|dossier/i);
  }
});

test("pages send security headers and break none of their own rules", async ({ page, request }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { violations: string[] };
    w.violations = [];
    addEventListener("securitypolicyviolation", (e) => w.violations.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  for (const path of PAGES) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    for (const rule of ["base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "object-src 'none'"]) {
      expect(headers["content-security-policy"]).toContain(rule);
    }
    expect(headers["content-security-policy"]).not.toContain("'unsafe-eval'");

    await page.goto(path);
    await expect(page.locator(".pin:visible").first()).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { violations: string[] }).violations)).toEqual([]);
  }
});

test("robots.txt and the sitemap point at the production address", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("https://brewscout-peach.vercel.app/sitemap.xml");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("https://brewscout-peach.vercel.app/cafe/bag-of-beans");
  expect(sitemap).not.toContain("/explore");
});
