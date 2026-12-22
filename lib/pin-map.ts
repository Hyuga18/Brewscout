import type { GeoJSONSource, LayerSpecification, Marker, StyleSpecification } from "maplibre-gl";
import type { CafeSummary } from "./cafes";
import { latteFrom } from "./filters";
import { cafeStatus } from "./format";
import { distanceMeters, isValidCoordinates, type LatLng } from "./geo";

type MapLibre = typeof import("maplibre-gl");

/** Which cafés the map shows. `current` is the café whose page is open; `from` is the visitor. */
export type MapView = { slugs: string[]; current: string | null; from: LatLng | null };

// Free OpenStreetMap-based vector tiles, no API key: https://openfreemap.org
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const CAVITE = { lat: 14.28, lng: 120.94 };
const TAG = { width: 52, height: 32 };

const LAND = "#fbfafa";
const WATER = "#dfe7ea";
const HIDDEN_LAYERS = /^(park|landcover|landuse|boundary|railway|aeroway|tunnel)|_casing$|_subtle$|shield/;

/** Repaints the stock map in Brewscout's colours and drops what a café map does not need. */
function repaint(_: StyleSpecification | undefined, style: StyleSpecification): StyleSpecification {
  const layers = style.layers
    .filter((layer) => !HIDDEN_LAYERS.test(layer.id))
    .map((layer): LayerSpecification => {
      const { id } = layer;
      if (layer.type === "background") return { ...layer, paint: { "background-color": LAND } };
      if (layer.type === "fill") {
        const color = id === "water" ? WATER : id === "building" ? "#f3f0f0" : LAND;
        return { ...layer, paint: { ...layer.paint, "fill-color": color } };
      }
      if (layer.type === "line") {
        const color = id.startsWith("waterway")
          ? WATER
          : id.includes("motorway")
            ? "#d2cccc"
            : id.includes("major")
              ? "#dfdada"
              : "#eae6e6";
        return { ...layer, paint: { ...layer.paint, "line-color": color } };
      }
      if (layer.type === "symbol") {
        return { ...layer, paint: { ...layer.paint, "text-color": /water/.test(id) ? "#7f8b91" : "#6f6869" } };
      }
      return layer;
    });
  return { ...style, layers };
}

/** Price tags on a map. Crowded tags shrink to dots and grow back as you zoom in. */
export function createPinMap(
  maplibre: MapLibre,
  container: HTMLElement,
  cafes: CafeSummary[],
  onSelect: (slug: string | null) => void,
) {
  maplibre.setWorkerUrl("/maplibre-gl-worker.mjs");
  const wide = () => container.clientWidth > 440;
  const map = new maplibre.Map({
    container,
    center: [CAVITE.lng, CAVITE.lat],
    zoom: 9.7,
    minZoom: 8,
    maxZoom: 18,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    renderWorldCopies: false,
    attributionControl: false,
  });
  map.touchZoomRotate.disableRotation();
  // On a phone the bottom corners belong to the Map button and the café card, and the credit folds into its
  // (i) button after five seconds so it does not cover pins.
  map.addControl(new maplibre.AttributionControl({ compact: true }), wide() ? "bottom-right" : "top-left");
  const fold = setTimeout(() => {
    if (!wide()) container.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show");
  }, 5000);
  map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
  map.setStyle(STYLE_URL, { transformStyle: repaint });
  // An invisible box under every price tag, so the map drops town names that a tag would cut through.
  map.once("style.load", () => {
    map.addImage("tag", { width: TAG.width, height: TAG.height, data: new Uint8Array(TAG.width * TAG.height * 4) });
    map.addSource("tags", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({
      id: "tags",
      type: "symbol",
      source: "tags",
      layout: { "icon-image": "tag", "icon-allow-overlap": true, "icon-padding": 0 },
    });
    taggedKey = "";
    schedule();
  });

  let shown = new Set<string>();
  let selected: string | null = null;
  let visitor: Marker | null = null;
  let frame = 0;
  let moved = false;
  let taggedKey = "";

  const pins = cafes
    .filter((cafe) => isValidCoordinates(cafe.lat, cafe.lng))
    .map((cafe) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pin";
      // Keyboard and screen reader users get the same cafés from the list.
      button.tabIndex = -1;
      button.dataset.slug = cafe.slug;
      const tag = button.appendChild(document.createElement("span"));
      tag.textContent = `₱${latteFrom(cafe) ?? "?"}`;
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelect(cafe.slug);
      });
      new maplibre.Marker({ element: button }).setLngLat(cafe).addTo(map);
      return { cafe, button, open: false };
    });

  // ponytail: compares every pair of tags; fine for hundreds of cafés, use a grid for thousands.
  const declutter = () => {
    frame = 0;
    const tags: { x: number; y: number; cafe: CafeSummary }[] = [];
    const visible = pins.filter((pin) => {
      const show = shown.has(pin.cafe.slug) || pin.cafe.slug === selected;
      pin.button.hidden = !show;
      return show;
    });
    const isSelected = (pin: (typeof pins)[number]) => pin.cafe.slug === selected;
    visible.sort(
      (a, b) =>
        Number(isSelected(b)) - Number(isSelected(a)) ||
        Number(b.open) - Number(a.open) ||
        (latteFrom(a.cafe) ?? Infinity) - (latteFrom(b.cafe) ?? Infinity) ||
        a.cafe.slug.localeCompare(b.cafe.slug),
    );
    for (const pin of visible) {
      const at = map.project(pin.cafe);
      const fits = !tags.some((t) => Math.abs(t.x - at.x) < TAG.width && Math.abs(t.y - at.y) < TAG.height);
      if (fits) tags.push({ x: at.x, y: at.y, cafe: pin.cafe });
      pin.button.dataset.mode = fits ? "tag" : "dot";
      pin.button.dataset.selected = String(isSelected(pin));
      pin.button.style.zIndex = isSelected(pin) ? "3" : fits ? "2" : "1";
    }

    const source = map.getSource<GeoJSONSource>("tags");
    const key = tags.map((t) => t.cafe.slug).join();
    if (!source || key === taggedKey) return;
    taggedKey = key;
    source.setData({
      type: "FeatureCollection",
      features: tags.map(({ cafe }) => ({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: [cafe.lng, cafe.lat] },
      })),
    });
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(declutter);
  };
  map.on("move", schedule);
  map.on("resize", schedule);
  map.on("click", () => onSelect(null));

  const duration = () =>
    !moved || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;

  return {
    setTime(now: number) {
      for (const pin of pins) {
        const status = cafeStatus(pin.cafe, now);
        pin.open = status.open;
        pin.button.dataset.open = String(status.open);
        const price = latteFrom(pin.cafe);
        pin.button.setAttribute(
          "aria-label",
          `${pin.cafe.name}, ${price == null ? "latte price not known" : `latte from ₱${price}`}, ${status.text}`,
        );
      }
      schedule();
    },
    select(slug: string | null) {
      selected = slug;
      schedule();
    },
    show(view: MapView) {
      shown = new Set(view.slugs);
      schedule();
      map.resize();

      visitor?.remove();
      visitor = null;
      const from = view.from && distanceMeters(view.from, CAVITE) < 150_000 ? view.from : null;
      if (from) {
        const dot = document.createElement("div");
        dot.className = "visitor";
        dot.title = "You are here";
        visitor = new maplibre.Marker({ element: dot }).setLngLat(from).addTo(map);
      }

      const at = (slug: string) => pins.find((pin) => pin.cafe.slug === slug)?.cafe;
      const current = view.current && at(view.current);
      if (current) {
        map.easeTo({ center: current, zoom: Math.max(map.getZoom(), 12), duration: duration() });
      } else {
        // Sorted from the visitor, the first few are the ones they came to see.
        const points: LatLng[] = (from ? view.slugs.slice(0, 5) : view.slugs).flatMap((slug) => at(slug) ?? []);
        if (!points.length) return;
        const bounds = new maplibre.LngLatBounds();
        for (const { lng, lat } of from ? [...points, from] : points) bounds.extend([lng, lat]);
        map.fitBounds(bounds, {
          padding: wide() ? { top: 70, bottom: 90, left: 70, right: 70 } : { top: 34, bottom: 34, left: 40, right: 40 },
          maxZoom: 13,
          duration: duration(),
        });
      }
      moved = true;
    },
    remove() {
      clearTimeout(fold);
      cancelAnimationFrame(frame);
      map.remove();
    },
  };
}

export type PinMap = ReturnType<typeof createPinMap>;
