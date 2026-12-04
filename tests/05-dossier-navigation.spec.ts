import { test, expect } from "@playwright/test";

test.describe("Data Integrity & Dossier QA Suite", () => {
  test("Navigating to a cafe dossier page loads successfully", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("li[id^='cafe-']").first()).toBeVisible({ timeout: 10000 });

    const firstCardLink = page.locator("li[id^='cafe-'] a[href^='/cafe/']").first();
    const href = await firstCardLink.getAttribute("href");
    expect(href).toMatch(/^\/cafe\/[a-z0-9-]+$/);

    await firstCardLink.click();
    await expect(page).toHaveURL(new RegExp(href!));

    // Check h1 contains cafe name
    const heading = page.locator("article h1");
    await expect(heading).toBeVisible();

    // Check operating hours chronometer or schedule is present
    await expect(page.locator("text=/Today ·|Operating Rhythm|Hours|Open|Closed/i").first()).toBeVisible();

    // Check Directions button
    const directionsLink = page.getByRole("link", { name: /directions.*google maps/i });
    if (await directionsLink.count() > 0) {
      const gmapsHref = await directionsLink.getAttribute("href");
      expect(gmapsHref).toMatch(/google\.com\/maps/);
      expect(await directionsLink.getAttribute("target")).toBe("_blank");
      expect(await directionsLink.getAttribute("rel")).toContain("noopener");
    }
  });

  test("Invalid slug triggers 404 page gracefully", async ({ page }) => {
    const response = await page.goto("/cafe/non-existent-cafe-slug-404-test");
    expect([200, 404]).toContain(response?.status());
    await expect(page.locator("text=/Not Found|404/i").first()).toBeVisible();
  });

  test("Placeholder slug renders not-found page", async ({ page }) => {
    const response = await page.goto("/cafe/__placeholder__");
    expect([200, 404]).toContain(response?.status());
    await expect(page.getByRole("heading", { name: /Café not found/i })).toBeVisible();
  });

  test("Malformed probe slug renders not-found page gracefully", async ({ page }) => {
    const response = await page.goto("/cafe/wp-login.php");
    expect([200, 404]).toContain(response?.status());
    await expect(page.getByRole("heading", { name: /Café not found/i })).toBeVisible();
  });

  test("Security headers include static CSP, omit X-Powered-By, and trigger zero CSP violations", async ({
    page,
    request,
  }) => {
    for (const route of ["/", "/explore", "/cafe/bag-of-beans"]) {
      const res = await request.get(route);
      expect(res.status()).toBe(200);
      const headers = res.headers();
      expect(headers["x-powered-by"]).toBeUndefined();
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["x-frame-options"]).toBe("DENY");
      const csp = headers["content-security-policy"];
      expect(csp).toContain("base-uri 'self'");
      expect(csp).toContain("form-action 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("worker-src 'self' blob:");
      expect(csp).not.toContain("'unsafe-eval'");
    }

    await page.addInitScript(() => {
      const w = window as unknown as { __cspViolations?: string[] };
      w.__cspViolations = [];
      window.addEventListener("securitypolicyviolation", (event) => {
        w.__cspViolations?.push(`${event.violatedDirective}: ${event.blockedURI}`);
      });
    });

    for (const route of ["/", "/explore", "/cafe/bag-of-beans", "/about"]) {
      await page.goto(route, { waitUntil: "load" });
      await expect(page.locator("h1, main").first()).toBeVisible({ timeout: 10000 });
      if (route === "/" || route === "/explore") {
        await expect(page.locator(".brewscout-marker").first()).toBeVisible({ timeout: 15000 });
      } else if (route === "/cafe/bag-of-beans") {
        await expect(page.locator("canvas.maplibregl-canvas").first()).toBeVisible({ timeout: 15000 });
      }
      const violations = await page.evaluate(
        () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      );
      expect(violations).toEqual([]);
    }
  });

  test("About page loads cleanly with design system tokens", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("text=/Brewscout/i").first()).toBeVisible();
  });
});
