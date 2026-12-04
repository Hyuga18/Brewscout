import { getCuratedCoverPhoto, getCuratedPhotos } from "@/lib/cafe-photos";

export type FieldGuideIconName = "ridge" | "garden" | "beans" | "moon";

export type PhotoLicense = {
  label: string;
  url: string;
};

export type FieldGuide = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  icon: FieldGuideIconName;
  badge: string;
  accentColor: string;
  cafeSlugs: string[];
  filterTags?: string[];
  city?: string;
  coverPhoto: string;
  photoAlt: string;
  photoCredit: string;
  photoSourceUrl: string;
  photoLicense?: PhotoLicense;
};

function requireCafePhoto(slug: string, index = 0) {
  const photo = index === 0 ? getCuratedCoverPhoto(slug) : getCuratedPhotos(slug)[index];
  if (!photo || !photo.sourceUrl) {
    throw new Error(`Missing verified curated photo for field guide slug "${slug}" (index ${index})`);
  }
  return {
    coverPhoto: photo.url,
    photoCredit: photo.credit,
    photoSourceUrl: photo.sourceUrl,
  };
}

const ruinedProjectPhoto = requireCafePhoto("ruined-project-tagaytay");
const bagOfBeansExteriorPhoto = requireCafePhoto("bag-of-beans", 1);
const caffeenaPhoto = requireCafePhoto("caffeena-bacoor");

export const FIELD_GUIDES: FieldGuide[] = [
  {
    id: "taal-ridge",
    slug: "taal-ridge",
    title: "Taal Ridge & Sunsets",
    tagline: "Volcanic views, open-air ridges, and cool mountain air",
    description:
      "Iconic coffee stops perched along the Tagaytay ridge with sweeping panoramas of Taal Volcano and Lake.",
    icon: "ridge",
    badge: "Tagaytay Ridge",
    accentColor: "#9c4a2f",
    cafeSlugs: [
      "kopakoppi-cafe-tagaytay",
      "16th-cent-koffie",
      "bag-of-beans",
      "ruined-project-tagaytay",
      "tsokolateria",
    ],
    filterTags: ["with-view"],
    city: "Tagaytay",
    ...ruinedProjectPhoto,
    photoAlt: "Ruined Project? open-air garden seating surrounded by pine trees in Tagaytay",
  },
  {
    id: "secret-gardens",
    slug: "secret-gardens",
    title: "Secret Garden Sanctuaries",
    tagline: "Lush botanical courtyards and heritage architecture",
    description:
      "Tucked-away garden estates in Silang surrounded by rare exotic flora, heirloom trees, and artisan roasts.",
    icon: "garden",
    badge: "Silang Sanctuaries",
    accentColor: "#3b5e43",
    cafeSlugs: [
      "cafe-agapita-silang",
      "gourmets-cafe-silang",
      "conchas-garden-cafe",
      "greenhouse-cafe",
      "haze-coffee-house-silang",
    ],
    filterTags: ["al-fresco", "aesthetic"],
    city: "Silang",
    ...bagOfBeansExteriorPhoto,
    photoAlt: "Bag of Beans garden courtyard exterior in Tagaytay",
  },
  {
    id: "barako-belt",
    slug: "barako-belt",
    title: "Kapeng Barako Heritage",
    tagline: "The cradle of Philippine Liberica and farm cooperatives",
    description:
      "Journey through the coffee capital of Amadeo to taste authentic single-origin Liberica and historic community roasteries.",
    icon: "beans",
    badge: "Amadeo Coffee Capital",
    accentColor: "#6f4325",
    cafeSlugs: [
      "kape-amadeo",
      "cafe-amadeo-amadeo",
      "kaffe-belardo-amadeo",
      "calle-crisanto-amadeo",
      "ricardos-coffee-classic-cuisine-amadeo",
    ],
    filterTags: ["local-beans"],
    city: "Amadeo",
    coverPhoto: "/guides/amadeo-coffee-mural.jpg",
    photoAlt: "Coffee Culture and Heritage mural in Amadeo, Cavite",
    photoCredit: "Ralffralff / Wikimedia Commons",
    photoSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Coffee_Culture_%26_Heritage_Mural,_Amadeo,_Cavite,_May_2025_(1).jpg",
    photoLicense: {
      label: "CC BY-SA 4.0",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    id: "late-night",
    slug: "late-night",
    title: "Late-Night & 24/7 Nooks",
    tagline: "High-speed Wi-Fi, abundant outlets, and midnight brewing",
    description:
      "Remote-work retreats and midnight pitstops that stay open late or around the clock for night-owl drives.",
    icon: "moon",
    badge: "Night Owl Nooks",
    accentColor: "#24334a",
    cafeSlugs: [
      "kopakoppi-cafe-tagaytay",
      "barista-loft",
      "cafe-severino",
      "alab-grounds",
      "tinatangi-cafe",
    ],
    filterTags: ["open-late", "fast-wifi"],
    ...caffeenaPhoto,
    photoAlt: "Caffeena specialty coffee storefront at NOMO in Bacoor, Cavite",
  },
];

export function getFieldGuideBySlug(slug: string): FieldGuide | null {
  if (!slug) return null;
  return FIELD_GUIDES.find((g) => g.slug === slug) ?? null;
}

export function getAllFieldGuides(): FieldGuide[] {
  return [...FIELD_GUIDES];
}
