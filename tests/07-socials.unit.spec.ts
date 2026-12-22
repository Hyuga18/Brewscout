import { expect, test } from "@playwright/test";
import { getCuratedSocials } from "@/lib/cafe-socials";

test.describe("Official social profiles", () => {
  test("getCuratedSocials protects against prototype collisions and maintains defensive copying", () => {
    // Prototype pollution & reserved keys
    expect(getCuratedSocials("__proto__")).toBeNull();
    expect(getCuratedSocials("constructor")).toBeNull();
    expect(getCuratedSocials("toString")).toBeNull();
    expect(getCuratedSocials("valueOf")).toBeNull();
    expect(getCuratedSocials("hasOwnProperty")).toBeNull();
    expect(getCuratedSocials("")).toBeNull();
    expect(getCuratedSocials("non-existent-cafe-slug")).toBeNull();

    // Canonical & alias resolution
    const canonical = getCuratedSocials("kopakoppi-cafe-tagaytay");
    const alias = getCuratedSocials("kopakoppi-cafe");
    expect(canonical).not.toBeNull();
    expect(alias).not.toBeNull();
    expect(canonical?.fbUrl).toBe("https://facebook.com/kopakoppicafe");
    expect(alias?.fbUrl).toBe("https://facebook.com/kopakoppicafe");

    // Defensive copy verification: mutating copy does not mutate subsequent calls
    if (canonical) {
      canonical.fbUrl = "https://mutated.com";
    }
    const fresh = getCuratedSocials("kopakoppi-cafe-tagaytay");
    expect(fresh?.fbUrl).toBe("https://facebook.com/kopakoppicafe");
  });
});
