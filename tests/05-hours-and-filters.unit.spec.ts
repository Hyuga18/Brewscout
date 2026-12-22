import { expect, test } from "@playwright/test";
import type { CafeSummary } from "@/lib/cafes";
import { filtersToHref, headline, listCafes, NO_FILTERS, parseFilters } from "@/lib/filters";
import { cafeStatus, formatTime, hoursLines, opensLate } from "@/lib/format";

const at = (manilaTime: string) => Date.parse(`${manilaTime}+08:00`);
const daily = (opens: string, closes: string, days = [0, 1, 2, 3, 4, 5, 6]) => ({
  is24h: false,
  hours: days.map((dayOfWeek) => ({ dayOfWeek, opens, closes })),
});

test.describe("Opening hours", () => {
  // 2026-11-09 is a Monday.
  const monday = daily("08:00:00", "20:00:00", [1]);
  const friday = daily("18:00:00", "02:00:00", [5]);
  const cases: [string, Parameters<typeof cafeStatus>[0], string, boolean, string][] = [
    ["24 hours", { is24h: true, hours: [] }, "2026-11-09T03:00", true, "Open 24 hours"],
    ["no hours on record", { is24h: false, hours: [] }, "2026-11-09T12:00", false, "Hours not known"],
    ["midday", monday, "2026-11-09T12:00", true, "Open until 8 PM"],
    ["the minute it opens", monday, "2026-11-09T08:00", true, "Open until 8 PM"],
    ["about to close", monday, "2026-11-09T19:15", true, "Closes soon, at 8 PM"],
    ["the minute it closes", monday, "2026-11-09T20:00", false, "Closed, opens 8 AM Monday"],
    ["before opening", monday, "2026-11-09T07:00", false, "Closed, opens 8 AM"],
    ["the night before", monday, "2026-11-08T22:00", false, "Closed, opens 8 AM tomorrow"],
    ["past-midnight window, same evening", friday, "2026-11-13T23:00", true, "Open until 2 AM"],
    ["past-midnight window, next morning", friday, "2026-11-14T00:30", true, "Open until 2 AM"],
    ["past-midnight window, nearly over", friday, "2026-11-14T01:30", true, "Closes soon, at 2 AM"],
    ["open all day, entered as 00:00-24:00", daily("00:00:00", "00:00:00", [1]), "2026-11-09T12:00", true, "Open until midnight"],
    ["past-midnight window, over", friday, "2026-11-14T02:30", false, "Closed, opens 6 PM Friday"],
  ];
  for (const [name, schedule, time, open, text] of cases) {
    test(name, () => expect(cafeStatus(schedule, at(time))).toEqual({ open, text }));
  }

  test("times, weekly lines and late hours read naturally", () => {
    expect(["00:00:00", "12:00:00", "16:30:00", "00:15:00"].map(formatTime)).toEqual([
      "midnight",
      "noon",
      "4:30 PM",
      "12:15 AM",
    ]);
    expect(hoursLines(daily("00:00:00", "00:00:00"))).toEqual(["Daily, 24 hours"]);
    expect(hoursLines(daily("08:00:00", "22:00:00"))).toEqual(["Daily, 8 AM–10 PM"]);
    expect(hoursLines(daily("08:00:00", "22:00:00", [1, 2, 3, 4, 5, 6]))).toEqual([
      "Mon–Sat, 8 AM–10 PM",
      "Sunday, Closed",
    ]);
    expect(opensLate(daily("08:00:00", "22:00:00"), at("2026-11-09T12:00"))).toBe(false);
    expect(opensLate(daily("08:00:00", "23:00:00"), at("2026-11-09T12:00"))).toBe(true);
    expect(opensLate(friday, at("2026-11-13T12:00"))).toBe(true);
    expect(opensLate(friday, at("2026-11-12T12:00"))).toBe(false);
  });
});

test.describe("Filters", () => {
  const cafe = (over: Partial<CafeSummary>): CafeSummary => ({
    id: over.slug ?? "x",
    name: over.slug ?? "x",
    slug: "x",
    city: "Silang",
    lat: 14.2,
    lng: 120.9,
    priceMin: 100,
    priceMax: 120,
    tags: [],
    ...daily("08:00:00", "20:00:00"),
    ...over,
  });
  const cafes = [
    cafe({ slug: "b-far", lat: 14.4, tags: ["outlets"] }),
    cafe({ slug: "a-shut", hours: [], city: "Dasmariñas" }),
    cafe({ slug: "c-near", priceMin: null, priceMax: 180, tags: ["with-view"] }),
    cafe({ slug: "d-unpriced", lat: 14.3, priceMin: null, priceMax: null, city: null }),
  ];
  const noon = at("2026-11-09T12:00");
  const list = (change: Partial<typeof NO_FILTERS>, saved = new Set<string>(), from?: { lat: number; lng: number }) =>
    listCafes(cafes, { ...NO_FILTERS, ...change }, noon, saved, from).map((row) => row.cafe.slug);

  test("each filter keeps the right cafés, open ones first", () => {
    expect(list({})).toEqual(["b-far", "c-near", "d-unpriced", "a-shut"]);
    expect(list({}, undefined, { lat: 14.2, lng: 120.9 })).toEqual(["c-near", "d-unpriced", "b-far", "a-shut"]);
    expect(list({ openNow: true })).not.toContain("a-shut");
    expect(list({ work: true })).toEqual(["b-far"]);
    expect(list({ tags: ["with-view"] })).toEqual(["c-near"]);
    expect(list({ maxPrice: 120 })).toEqual(["b-far", "a-shut"]);
    expect(list({ city: "Dasmarinas" })).toEqual(["a-shut"]);
    expect(list({ query: "OUTLETS" })).toEqual(["b-far"]);
    expect(list({ savedOnly: true }, new Set(["c-near"]))).toEqual(["c-near"]);
  });

  test("the address round-trips and ignores nonsense", () => {
    const filters = { ...NO_FILTERS, query: "a&b", city: "Dasmariñas", tags: ["quiet"], maxPrice: 150, late: true };
    expect(parseFilters(new URL(filtersToHref(filters), "http://x").searchParams)).toEqual(filters);
    expect(parseFilters(new URLSearchParams("price=-5&open=yes&guide=old"))).toEqual(NO_FILTERS);
    expect(filtersToHref(NO_FILTERS)).toBe("/");
  });

  test("the heading reads as a sentence", () => {
    const say = (change: Partial<typeof NO_FILTERS>, count: number, open: number) =>
      headline({ ...NO_FILTERS, ...change }, count, open);
    expect(say({}, 50, 46)).toBe("50 cafés in Cavite, 46 open now");
    expect(say({ work: true }, 10, 0)).toBe("10 cafés for work in Cavite, none open now");
    expect(say({ openNow: true, tags: ["with-view"], city: "Tagaytay" }, 5, 5)).toBe(
      "5 cafés open now with a view in Tagaytay",
    );
    expect(say({ savedOnly: true }, 1, 1)).toBe("1 saved café in Cavite, open now");
    expect(say({ savedOnly: true }, 0, 0)).toBe("Nothing saved here yet");
    expect(say({ late: true }, 0, 0)).toBe("Nothing fits all of that");
  });
});
