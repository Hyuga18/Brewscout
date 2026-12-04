# Brewscout Photo Sourcing Audit & Replacement Tracker

Date: 2026-12-03

This ledger tracks Step 8 from `docs/review/2026-11-10-code-and-design-review.md` and enforces the sourcing policy in `CLAUDE.md`:

- Use only official cafe-owned photography (from official websites or official FB/IG pages with credit and source link), personal photographs, or openly licensed photography (CC0 / CC BY / CC BY-SA).
- Never use third-party aggregators (Restaurant Guru, Wanderlog, Foodpanda), third-party food/travel blogs or magazines, generic stock photos masquerading as real venues, CGI subdivision renders, or flat logos as venue cover photos.
- Do not scrape Google Maps or Facebook.

## Summary

| Status | Count | Notes |
| --- | ---: | --- |
| Verified and live | 4 | Official owner photography (3) + Wikimedia Commons CC0 (1) |
| Awaiting verified photo | 46 | Removed 16 aggregators, 3 delivery platforms, 17 blogs/media, 5 Unsplash stock, 3 flat logos, 1 CGI render, 1 graphic banner |
| Regional guide asset | 1 | `public/guides/amadeo-coffee-mural.jpg` (1280x964, Ralffralff / [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Coffee_Culture_%26_Heritage_Mural,_Amadeo,_Cavite,_May_2025_(1).jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) |

## Verified and Live (4 Cafes)

| Slug | Cafe | City | Files | Attribution | Source |
| --- | --- | --- | --- | --- | --- |
| `bag-of-beans` | Bag of Beans | Tagaytay | `cover.jpg` (781x547), `exterior.jpg` (688x473) *(official; below 800px target, candidate for higher-res official upgrade)* | Bag of Beans Official | [bagofbeans.com](https://bagofbeans.com) |
| `tsokolateria` | Tsokolateria | Tagaytay | `cover.jpg` (1080x1080), `champorado.jpg` (1003x819) | Tsokolateria Artisanal Café (Happy Concept Group) | [happyconceptgroup.com/tsokolateria](https://happyconceptgroup.com/tsokolateria/) |
| `ruined-project-tagaytay` | Ruined Project | Tagaytay | `cover.jpg` (1600x900) | Ruined Project? Official | [facebook.com/ruinedprojectph](https://facebook.com/ruinedprojectph) |
| `caffeena-bacoor` | Caffeena | Bacoor | `cover.jpg` (1280x960) | Wikimedia Commons (CC0) | [Wikimedia Commons file](https://commons.wikimedia.org/wiki/File:Caffeena_caf%C3%A9_storefront_at_NOMO,_Bacoor,_Cavite_%E2%80%94_25_Feb_2022.jpg) |

### Temporary Field Guide Stand-In Covers

While only 4 cafés have verified photographs on file, two Field Guide cards in `lib/field-guides.ts` reuse verified photos from outside their route's café list and should be swapped once matching venues are verified:

- `secret-gardens` (Silang Sanctuaries) currently uses `bag-of-beans/exterior.jpg` (Tagaytay). Swap when a Silang garden café photo (for example `cafe-agapita-silang` or `gourmets-cafe-silang`) is verified.
- `late-night` (Late-Night & 24/7 Nooks) currently uses `caffeena-bacoor/cover.jpg` (Bacoor). Swap when a late-night café photo (for example `kopakoppi-cafe-tagaytay` or `tinatangi-cafe`) is verified.

## Awaiting Verified Photos (46 Cafes)

Ordered by verification priority from `CLAUDE.md` (Tagaytay, Silang, Dasmariñas, General Trias, Imus, Bacoor, Kawit, Cavite City, Amadeo). Venues in this list currently render the built-in editorial fallback card until a verified photo is added.

| # | Slug | Cafe | City | Reason Removed | Official Channels |
| ---: | --- | --- | --- | --- | --- |
| 1 | `kopakoppi-cafe-tagaytay` | Kopakoppi Cafe | Tagaytay | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/kopakoppicafe), [Instagram](https://instagram.com/kopakoppicafe) |
| 2 | `16th-cent-koffie` | 16th Cent Koffie | Tagaytay | Blog-style 1200x630 graphic banner with script overlay | [Facebook](https://facebook.com/16thcentkoffie), [Instagram](https://instagram.com/16thcentkoffie) |
| 3 | `greenhouse-cafe` | Greenhouse Cafe | Tagaytay | Third-party media/blog (WindowSeat.ph) | [Facebook](https://facebook.com/greenhousecafetagaytay), [Instagram](https://instagram.com/greenhousecafetagaytay) |
| 4 | `barista-loft` | Barista Loft | Tagaytay | Third-party media/blog (PlaceJoys) | [Facebook](https://facebook.com/baristalofttagaytay), [Instagram](https://instagram.com/baristaloft) |
| 5 | `cafe-severino` | Cafe Severino | Tagaytay | Third-party media/blog (Reddit Cavite) | [Facebook](https://facebook.com/CafeSeverinotagaytay), [Instagram](https://instagram.com/cafeseverino) |
| 6 | `kape-mo-to` | Kape Mo-To | Tagaytay | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/KapeMoToTagaytay) |
| 7 | `stellar-brews` | Stellar Brews | Tagaytay | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/stellarbrewingcafe) |
| 8 | `cafe-agapita-silang` | Cafe Agapita | Silang | Third-party media/blog (WindowSeat.ph) | [Website](http://cafeagapita.com), [Facebook](https://facebook.com/CafeAgapita), [Instagram](https://instagram.com/cafeagapita) |
| 9 | `cafe-dalgona-silang` | Cafe Dalgona | Silang | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/cafedalgonasilang) |
| 10 | `gourmets-cafe-silang` | Gourmet's Cafe | Silang | Third-party media/blog (Philippine Primer) | [Website](https://gourmetfarms.com.ph), [Facebook](https://facebook.com/GourmetFarmsPh) |
| 11 | `conchas-garden-cafe` | Concha's Garden Cafe | Silang | Third-party media/blog (Philippine Primer) | [Facebook](https://facebook.com/ConchasGardenCafe), [Instagram](https://instagram.com/conchasgardencafe) |
| 12 | `haze-coffee-house-silang` | Haze Coffee House | Silang | Generic Unsplash stock photo (not the actual venue) | [Facebook](https://facebook.com/hazecoffeehouse) |
| 13 | `kape-amadeo` | Kape Amadeo | Silang | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/kapeamadeo) |
| 14 | `leonardas-brew-silang` | Leonarda's Brew | Silang | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/leonardasbrew) |
| 15 | `forastero-cafe` | Forastero Cafe | Silang | Third-party media/blog (Elaine Dogelio) | [Facebook](https://facebook.com/forasterocafesilang) |
| 16 | `7mj-arts-and-drafts-biz-cafe` | 7MJ Arts and Drafts Biz Cafe | Silang | Generic Unsplash stock photo (not the actual venue) | [Facebook](https://facebook.com/7MJArtsandDraftsBizCafe) |
| 17 | `bean-town-cafe` | Bean Town Cafe | Silang | Third-party media/blog (Bantog Backpackers) | [Facebook](https://facebook.com/beantowncafesilang) |
| 18 | `coffee-and-beyond` | Coffee & Beyond | Dasmariñas | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/coffeeandbeyondph) |
| 19 | `forresta-cafe-dasmarinas` | Forresta Cafe | Dasmariñas | 3D subdivision park CGI render, not a cafe photo | [Website](https://brittany.com.ph), [Facebook](https://facebook.com/forrestacafe) |
| 20 | `alab-grounds` | Alab Grounds | Dasmariñas | Generic Unsplash stock photo (not the actual venue) | [Facebook](https://facebook.com/AlabGrounds) |
| 21 | `tinatangi-cafe` | Tinatangi Café | Dasmariñas | Third-party media/blog (Mommy Levy) | [Website](https://tinatangi.com), [Facebook](https://facebook.com/TinatangiCafe), [Instagram](https://instagram.com/tinatangi_cafe) |
| 22 | `cafe-salvacion` | Café Salvacion | Dasmariñas | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/CafeSalvacionUD) |
| 23 | `grace-brew-cafe-dasmarinas` | Grace Brew Cafe | Dasmariñas | Third-party delivery platform (Foodpanda) | [Facebook](https://facebook.com/gracebrewcafe) |
| 24 | `brew-93` | Brew 93° | Dasmariñas | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/brew93coffee) |
| 25 | `bike-and-brew-club-dasmarinas` | Bike and Brew Club | Dasmariñas | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/bikeandbrewclub) |
| 26 | `kura-cafe` | Kura Cafe | General Trias | Third-party media/blog (Jon to the World) | [Facebook](https://facebook.com/kuracafeph), [Instagram](https://instagram.com/kuracafegentri) |
| 27 | `cafe-blk-and-brwn` | Cafe BLK&BRWN | General Trias | Flat square brand logo, not a venue photograph | [Website](https://cafeblkandbrwn.pages.dev), [Facebook](https://facebook.com/cafeblkandbrwn) |
| 28 | `cafe-mia-at-the-primrose-general-trias` | Cafe Mia at The Primrose | General Trias | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/CafeMiaAtThePrimrose) |
| 29 | `brainstorms-and-brews-general-trias` | Brainstorms and Brews | General Trias | Flat square brand logo, not a venue photograph | [Website](https://www.brainstormsandbrews.com), [Facebook](https://facebook.com/brainstormsandbrews) |
| 30 | `cafe-10-23` | Cafe 10/23 | Imus | Third-party media/blog (ABS-CBN Metro.Style) | [Facebook](https://facebook.com/cafe1023), [Instagram](https://instagram.com/ten.twentythree) |
| 31 | `anabrew-st-imus` | Anabrew St. | Imus | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/anabrewst) |
| 32 | `beantage-coffee-imus` | Beantage Coffee | Imus | Third-party media/blog (Wanderfull Girl) | [Facebook](https://facebook.com/beantagecafe) |
| 33 | `bean-street-coffee-imus` | Bean Street Coffee | Imus | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/beanstreetcoffeeph) |
| 34 | `bakers-district-imus` | Baker's District | Imus | Flat square brand logo, not a venue photograph | [Website](https://bakersdistrictbakingingredientsandsupplies.cococart.co), [Facebook](https://facebook.com/bakersdistrictph) |
| 35 | `2nd-coffee` | 2nd Coffee | Imus | Third-party media/blog (Crown Asia) | [Facebook](https://facebook.com/2ndcoffeeph) |
| 36 | `aroma-brew-coffee` | Aroma Brew Coffee | Bacoor | Generic Unsplash stock photo (not the actual venue) | [Facebook](https://facebook.com/aromabrewcoffee) |
| 37 | `cafe-bela` | Café Bela | Bacoor | Third-party delivery platform (Foodpanda) | [Facebook](https://facebook.com/cafebela.bacoor) |
| 38 | `coffea-arabica` | Coffea Arabica | Bacoor | Third-party delivery platform (Foodpanda) | [Facebook](https://facebook.com/coffeaarabica.ph) |
| 39 | `hiwaga-cafe-kawit` | Hiwaga Cafe | Kawit | Third-party media/blog (TravelFeed) | [Facebook](https://facebook.com/hiwagacafe), [Instagram](https://instagram.com/hiwagacafe) |
| 40 | `inam-coffee-kawit` | INAM Coffee | Kawit | Generic Unsplash stock photo (not the actual venue) | [Facebook](https://facebook.com/inamcoffee) |
| 41 | `countryside-cafe-kawit` | Countryside Cafe | Kawit | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/countrysidesteakhouse) |
| 42 | `cafe-antix` | Cafe Antix | Cavite City | Third-party media/blog (Kate Alvarez (Kate Was Here)) | [Facebook](https://facebook.com/cafeantix), [Instagram](https://instagram.com/cafeantixofficial) |
| 43 | `cafe-amadeo-amadeo` | Cafe Amadeo | Amadeo | Third-party aggregator (Wanderlog) | [Facebook](https://facebook.com/cafeamadeo) |
| 44 | `kaffe-belardo-amadeo` | Kaffe Belardo | Amadeo | Third-party media/blog (Gastronomy by Joy) | [Facebook](https://facebook.com/kaffe.belardo) |
| 45 | `ricardos-coffee-classic-cuisine-amadeo` | Ricardo's Coffee + Classic Cuisine | Amadeo | Third-party media/blog (Travel with Karla) | [Facebook](https://facebook.com/RicardosCoffeeOfficial) |
| 46 | `calle-crisanto-amadeo` | Calle Crisanto | Amadeo | Third-party aggregator (Restaurant Guru) | [Facebook](https://facebook.com/callecrisanto) |

## Replacement Target Specs

- **Format:** JPEG or WebP (landscape preferred, target `>= 1200px` wide; minimum `800px` wide so hero galleries stay crisp on retina displays).
- **Subject:** Real interior, exterior, or signature drink/table shot of that specific venue. Avoid logos, menus, text banners, and third-party watermarks.
- **Attribution:** Always set `credit` (owner name, photographer, or license) and an `https://` `sourceUrl` pointing to the official venue page or open-license file page.

## How to Add a Verified Replacement

### Option A: Local curated cover (matches current workflow)
1. Save the verified photo to `public/cafes/<slug>/cover.jpg`.
2. Add the `<slug>` entry (with `url`, `credit`, `sourceUrl`, `isCover: true`) to `lib/cafe-photos.ts`.
3. Remove the venue from the awaiting table above and add it to the Verified and Live table.
4. Run `npm run typecheck`, `npm run lint`, `npm run build`, and Playwright (`tests/06-curated-photography.spec.ts` and `tests/11-explorer-and-geo-utils.spec.ts`).

### Option B: Supabase Storage bulk upload (`scripts/load-sheet.ts`)
1. Fill `photo_url`, `photo_credit`, and `photo_source_url` in the verification CSV.
2. Run a dry run first: `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/load-sheet.ts sheet.csv`.
3. Apply with `--apply` to upload into the `cafe-photos` bucket and insert into `photos` (`lib/cafes.ts` automatically prefers remote Supabase photos over local fallbacks).
