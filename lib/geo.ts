export type LatLng = { lat: number; lng: number };

export function isValidCoordinates(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

export function formatCoords(lat: number, lng: number): string {
  if (!isValidCoordinates(lat, lng)) return "";
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export type MapClusterPointInput = {
  id: string;
  lat: number;
  lng: number;
  openNow: boolean;
  priceMin: number | null;
};

export type CafePointFeature = {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: {
    id: string;
    openNow: boolean;
    priceMin: number | null;
  };
};

export type CafeFeatureCollection = {
  type: "FeatureCollection";
  features: CafePointFeature[];
};

export function cafesToGeoJson(cafes: MapClusterPointInput[]): CafeFeatureCollection {
  const features: CafePointFeature[] = [];
  for (const cafe of cafes) {
    if (!isValidCoordinates(cafe.lat, cafe.lng)) continue;
    features.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [cafe.lng, cafe.lat],
      },
      properties: {
        id: cafe.id,
        openNow: cafe.openNow,
        priceMin: cafe.priceMin,
      },
    });
  }
  return {
    type: "FeatureCollection",
    features,
  };
}

export function distanceMeters(a: LatLng, b: LatLng): number {
  if (
    !Number.isFinite(a.lat) ||
    !Number.isFinite(a.lng) ||
    !Number.isFinite(b.lat) ||
    !Number.isFinite(b.lng)
  ) {
    return 0;
  }
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  // Clamp to [0, 1] to prevent floating point drift from returning NaN in Math.asin
  const clampedH = Math.min(1, Math.max(0, h));
  return 2 * R * Math.asin(Math.sqrt(clampedH));
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "";
  if (meters < 995) {
    return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/** Parse a PostGIS point as returned by PostgREST (hex EWKB, e.g. "0101000020E6100000..."). */
export function parsePoint(hex: string): LatLng {
  if (!hex || typeof hex !== "string" || hex.length < 42) {
    return { lng: 0, lat: 0 };
  }
  const matches = hex.match(/../g);
  if (!matches) return { lng: 0, lat: 0 };
  const bytes = new Uint8Array(matches.map((b) => parseInt(b, 16)));
  const view = new DataView(bytes.buffer);
  const littleEndian = bytes[0] === 1;
  const type = view.getUint32(1, littleEndian);
  const offset = type & 0x20000000 ? 9 : 5; // skip SRID if present
  if (bytes.byteLength < offset + 16) {
    return { lng: 0, lat: 0 };
  }
  return {
    lng: view.getFloat64(offset, littleEndian),
    lat: view.getFloat64(offset + 8, littleEndian),
  };
}
