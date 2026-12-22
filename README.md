# Brewscout

A map of cafés in Cavite, Philippines, that answers three questions before you drive: is it open, what does a latte cost, and can I work there?

Live at [brewscout-peach.vercel.app](https://brewscout-peach.vercel.app).

Maps apps have the location and the hours, but Wi-Fi, outlets and prices are buried in reviews. Brewscout puts them on the list and on the pins. It is a personal project by [Meinard](https://github.com/Hyuga18).

## What it does

- Shows 50 cafés as a list and as price tags on a map. The two stay in step, and tapping a pin shows that café.
- Filters by open now, good for work, open late, view, a latte at ₱120 or less, town, name, and cafés you saved.
- Sorts by distance when you press Near me. Your location stays in the browser.
- Keeps the filters in the address, so a filtered list can be shared: `/?city=Tagaytay&work=1&open=1`.
- Works out "open now" in Manila time, including hours that run past midnight.
- Gives each café a page with its price, hours, what it is good for, what nobody has recorded yet, directions, and cafés close by.
- Can be added to a phone's home screen.

Saved cafés are kept in the browser. There are no accounts.

## Where the data comes from

Café locations started as an OpenStreetMap import. Prices, hours and tags were then researched online. None of the 50 cafés has been visited yet, so every café page says its details came from the web and gives the date they were last checked.

Four cafés have photos so far. Photos come from the cafés themselves or from openly licensed sources, always with a credit and a link. The current ones and their sources are in `lib/cafe-photos.ts`.

| Town | Cafés | |
|---|:---:|---|
| Tagaytay | 10 | 16th Cent Koffie, Bag of Beans, Barista Loft, Cafe Severino, Greenhouse Cafe, Kape Mo-To, Kopakoppi Cafe, Ruined Project, Stellar Brews, Tsokolateria |
| Silang | 10 | 7MJ Arts and Drafts Biz Cafe, Bean Town Cafe, Cafe Agapita, Cafe Dalgona, Concha's Garden Cafe, Forastero Cafe, Gourmet's Cafe, Haze Coffee House, Kape Amadeo, Leonarda's Brew |
| Dasmariñas | 8 | Alab Grounds, Bike and Brew Club, Brew 93°, Café Salvacion, Coffee & Beyond, Forresta Cafe, Grace Brew Cafe, Tinatangi Café |
| Imus | 6 | 2nd Coffee, Anabrew St., Baker's District, Bean Street Coffee, Beantage Coffee, Cafe 10/23 |
| Amadeo | 4 | Cafe Amadeo, Calle Crisanto, Kaffe Belardo, Ricardo's Coffee + Classic Cuisine |
| Bacoor | 4 | Aroma Brew Coffee, Café Bela, Caffeena, Coffea Arabica |
| General Trias | 4 | Brainstorms and Brews, Cafe BLK&BRWN, Cafe Mia at The Primrose, Kura Cafe |
| Kawit | 3 | Countryside Cafe, Hiwaga Cafe, INAM Coffee |
| Cavite City | 1 | Cafe Antix |

## How it is built

```mermaid
flowchart LR
    OSM[OpenStreetMap] -->|import-osm.ts| DB[(Supabase: Postgres + PostGIS)]
    Sheet[Review sheet] -->|load-sheet.ts| DB
    DB -->|cafes_near, read on the server| Next[Next.js on Vercel]
    Next --> List[List and café pages]
    Next --> Map[MapLibre + OpenFreeMap]
```

- Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4.
- MapLibre GL with OpenFreeMap tiles, so there is no map bill and no API key. The style is recoloured in the browser, in `lib/pin-map.ts`.
- Supabase, read on the server with the anon key. Row level security limits that key to published cafés. The browser never talks to Supabase.
- Pages are prerendered and refreshed about once a minute. Filtering and sorting happen in the browser.
- The type is Sofia Sans and Sofia Sans Extra Condensed. Neither has a peso sign, so `app/fonts` holds one drawn from Sofia's own P (SIL Open Font License 1.1).

## Run it

You need Node.js 20 or newer and a Supabase project with `supabase/migrations/0001_init.sql` applied.

```bash
git clone https://github.com/Hyuga18/Brewscout.git
cd Brewscout
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` before the last step:

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
# Only for the import scripts. Never expose this one to the browser.
SUPABASE_SERVICE_ROLE_KEY=<your-service-key>
```

Checks:

```bash
npm run typecheck
npm run lint
npm run build
npx playwright test    # starts the last build on port 3001
```

## Adding cafés

1. `npm run import:osm` pulls Cavite's cafés from OpenStreetMap as `unverified`.
2. `npm run fill:cities` fills in the town from OpenStreetMap boundaries.
3. `npm run load:sheet -- sheet.csv --apply` loads prices, hours, tags, links and photos from the review sheet. Without `--apply` it only shows what would change.

The site shows cafés whose status is `verified`. In the database that word means published.

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, tiles by [OpenFreeMap](https://openfreemap.org/). Café photos belong to the people credited beside them.
