"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { GeoJSONSource, Map as MapLibreMap, Marker, Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CafeSummary } from "@/lib/cafes";
import { formatPrice } from "@/lib/format";
import { cafesToGeoJson, isValidCoordinates } from "@/lib/geo";

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const CAVITE_CENTER: [number, number] = [120.925, 14.255];
const DEFAULT_ZOOM = 9.7;
const CLUSTER_SOURCE_ID = "brewscout-hero-cafes";
const CLUSTER_LAYER_ID = "brewscout-hero-index";
const CLUSTER_MAX_ZOOM = 13;
const CLUSTER_RADIUS = 48;

type ClusterMarkerEntry = {
  marker: Marker;
  el: HTMLDivElement;
  badgeEl: HTMLDivElement;
  coords: [number, number];
};

type CafeMarkerEntry = {
  marker: Marker;
  el: HTMLDivElement;
  dotEl: HTMLSpanElement;
  priceEl: HTMLSpanElement;
};

type Props = {
  cafes: CafeSummary[];
  className?: string;
  ariaLabel?: string;
};

export function HeroPreviewMap({
  cafes,
  className = "h-[340px] sm:h-[460px] lg:h-[520px] w-full",
  ariaLabel = "Interactive map of verified Cavite specialty cafés with latte price pins",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const clusterMarkersRef = useRef<Map<number, ClusterMarkerEntry>>(new Map());
  const cafeMarkersRef = useRef<Map<string, CafeMarkerEntry>>(new Map());
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  });

  const [isReady, setIsReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const validCafes = useMemo(
    () => cafes.filter((c) => isValidCoordinates(c.lat, c.lng)),
    [cafes],
  );
  const hasValidCafes = validCafes.length > 0;

  useEffect(() => {
    if (!hasValidCafes) return;
    const el = containerRef.current;
    if (!el) return;
    let rafId: number | null = null;
    const ro = new ResizeObserver(() => {
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        mapRef.current?.resize();
      });
    });
    ro.observe(el);
    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [hasValidCafes]);

  useEffect(() => {
    if (!hasValidCafes) return;
    let cancelled = false;
    let loaded = false;
    let contextLost = false;
    let map: MapLibreMap | null = null;
    let canvasEl: HTMLCanvasElement | null = null;
    let rafId: number | null = null;

    const clusterMarkers = clusterMarkersRef.current;
    const cafeMarkers = cafeMarkersRef.current;
    const cafesById = new Map(validCafes.map((c) => [c.id, c]));

    const clearAllMarkers = () => {
      for (const entry of clusterMarkers.values()) entry.marker.remove();
      clusterMarkers.clear();
      for (const entry of cafeMarkers.values()) entry.marker.remove();
      cafeMarkers.clear();
    };

    const handleContextLost = () => {
      contextLost = true;
      if (!cancelled) setMapError(true);
    };

    (async () => {
      let maplibre: typeof import("maplibre-gl");
      try {
        maplibre = await import("maplibre-gl");
      } catch {
        if (!cancelled) setMapError(true);
        return;
      }
      if (cancelled || !containerRef.current) return;
      maplibre.setWorkerUrl("/maplibre-gl-worker.mjs");

      try {
        map = new maplibre.Map({
          container: containerRef.current,
          style: STYLE_URL,
          center: CAVITE_CENTER,
          zoom: DEFAULT_ZOOM,
          minZoom: 8.5,
          maxZoom: 17,
          scrollZoom: false,
          cooperativeGestures: true,
          dragRotate: false,
          touchPitch: false,
          maxPitch: 0,
          fadeDuration: 0,
          renderWorldCopies: false,
          attributionControl: { compact: true },
        });
      } catch {
        if (!cancelled) setMapError(true);
        return;
      }

      mapRef.current = map;
      canvasEl = map.getCanvas();
      canvasEl.addEventListener("webglcontextlost", handleContextLost);
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

      const openPopup = (cafe: CafeSummary) => {
        if (!map || cancelled) return;
        popupRef.current?.remove();

        const cafeHref = `/cafe/${encodeURIComponent(cafe.slug)}`;
        const wrap = document.createElement("div");
        wrap.className = "p-3 min-w-[200px] max-w-[250px] space-y-1.5";

        const topRow = document.createElement("div");
        topRow.className = "flex items-center gap-1.5 pr-6 text-[11px] font-medium text-muted";

        const dot = document.createElement("span");
        dot.className = `size-2 rounded-full shrink-0 ${cafe.openNow ? "bg-open" : "bg-muted/45"}`;
        const statusText = document.createElement("span");
        statusText.textContent = `${cafe.openNow ? "Open now" : "Closed"}${cafe.city ? ` · ${cafe.city}` : ""}`;
        topRow.appendChild(dot);
        topRow.appendChild(statusText);

        const title = document.createElement("p");
        title.className = "font-display text-sm font-semibold text-espresso leading-snug";
        title.textContent = cafe.name;

        const priceLine = document.createElement("p");
        priceLine.className = "text-xs text-ink-sub tabular-nums";
        const formattedPrice = formatPrice(cafe.priceMin, cafe.priceMax);
        priceLine.textContent = formattedPrice
          ? `Standard latte ${formattedPrice}`
          : "Latte price not verified yet";

        const link = document.createElement("a");
        link.href = cafeHref;
        link.className =
          "inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1 text-xs font-semibold text-accent hover:text-espresso underline underline-offset-2";
        link.textContent = "Open dossier →";
        link.addEventListener("click", (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          routerRef.current.push(cafeHref);
        });

        wrap.appendChild(topRow);
        wrap.appendChild(title);
        wrap.appendChild(priceLine);
        wrap.appendChild(link);

        popupRef.current = new maplibre.Popup({
          closeButton: true,
          closeOnClick: true,
          offset: 16,
          maxWidth: "260px",
        })
          .setLngLat([cafe.lng, cafe.lat])
          .setDOMContent(wrap)
          .addTo(map);
      };

      const reconcileVisibleMarkers = () => {
        if (!map || cancelled || !map.getSource(CLUSTER_SOURCE_ID)) return;
        const bounds = map.getBounds();
        const features = map.querySourceFeatures(CLUSTER_SOURCE_ID);

        const nextClusters = new Map<number, { count: number; coords: [number, number] }>();
        const nextCafes = new Map<string, CafeSummary>();

        for (const feature of features) {
          if (feature.geometry.type !== "Point") continue;
          const coords = feature.geometry.coordinates as [number, number];
          if (!bounds.contains(coords)) continue;
          const props = feature.properties ?? {};

          if (props.cluster) {
            const clusterId = Number(props.cluster_id);
            const pointCount = Number(props.point_count);
            if (Number.isFinite(clusterId) && Number.isFinite(pointCount) && !nextClusters.has(clusterId)) {
              nextClusters.set(clusterId, { count: pointCount, coords });
            }
          } else if (typeof props.id === "string" && !nextCafes.has(props.id)) {
            const cafe = cafesById.get(props.id);
            if (cafe) nextCafes.set(cafe.id, cafe);
          }
        }

        // Remove stale cluster markers
        for (const [clusterId, entry] of clusterMarkers) {
          if (!nextClusters.has(clusterId)) {
            entry.marker.remove();
            clusterMarkers.delete(clusterId);
          }
        }

        // Add or update visible cluster markers in place
        for (const [clusterId, { count, coords }] of nextClusters) {
          const aria = `Zoom into cluster of ${count} cafés`;
          const existing = clusterMarkers.get(clusterId);
          if (existing) {
            existing.coords = coords;
            existing.badgeEl.textContent = String(count);
            existing.el.setAttribute("aria-label", aria);
            existing.marker.setLngLat(coords);
            continue;
          }

          const el = document.createElement("div");
          el.className = "brewscout-marker brewscout-cluster-marker z-20 flex size-11 items-center justify-center";
          el.setAttribute("role", "button");
          el.setAttribute("tabindex", "0");
          el.setAttribute("data-marker-type", "cluster");
          el.setAttribute("aria-label", aria);

          const badge = document.createElement("div");
          badge.className =
            "brewscout-cluster-badge flex size-9 items-center justify-center rounded-full border-2 border-surface bg-espresso text-xs font-bold text-paper shadow-md tabular-nums";
          badge.textContent = String(count);
          el.appendChild(badge);

          const entry: ClusterMarkerEntry = {
            marker: new maplibre.Marker({ element: el, anchor: "center" }).setLngLat(coords).addTo(map),
            el,
            badgeEl: badge,
            coords,
          };

          const expandCluster = async (e: Event) => {
            e.stopPropagation();
            if (cancelled || !map || mapRef.current !== map) return;
            const src = map.getSource(CLUSTER_SOURCE_ID) as GeoJSONSource | undefined;
            if (!src) return;
            const reducedMotion =
              typeof window !== "undefined" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const duration = reducedMotion ? 0 : 350;
            try {
              const zoom = await src.getClusterExpansionZoom(clusterId);
              if (cancelled || !map || mapRef.current !== map || !map.getSource(CLUSTER_SOURCE_ID)) {
                return;
              }
              map.easeTo({ center: entry.coords, zoom: Math.min(zoom + 0.5, 15.5), duration });
            } catch {
              if (cancelled || !map || mapRef.current !== map || !map.getSource(CLUSTER_SOURCE_ID)) {
                return;
              }
              map.easeTo({ center: entry.coords, zoom: Math.min(map.getZoom() + 2, 15), duration });
            }
          };

          el.addEventListener("click", expandCluster);
          el.addEventListener("keydown", (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              void expandCluster(e);
            }
          });

          clusterMarkers.set(clusterId, entry);
        }

        // Remove stale café markers
        for (const [id, entry] of cafeMarkers) {
          if (!nextCafes.has(id)) {
            entry.marker.remove();
            cafeMarkers.delete(id);
          }
        }

        // Add or update visible café price pins in place
        for (const [id, cafe] of nextCafes) {
          const priceText = cafe.priceMin != null ? `₱${cafe.priceMin}` : "Café";
          const aria = `${cafe.name}, ${cafe.city ?? "Cavite"}. ${cafe.openNow ? "Open now" : "Closed"}. ${priceText}.`;
          const existing = cafeMarkers.get(id);
          if (existing) {
            existing.dotEl.className = `size-1.5 rounded-full shrink-0 ${cafe.openNow ? "bg-open" : "bg-muted/45"}`;
            existing.priceEl.textContent = priceText;
            existing.el.setAttribute("aria-label", aria);
            continue;
          }

          const el = document.createElement("div");
          el.className = "brewscout-marker brewscout-cafe-marker z-10";
          el.setAttribute("role", "button");
          el.setAttribute("tabindex", "0");
          el.setAttribute("data-marker-type", "cafe");
          el.setAttribute("data-cafe-id", cafe.id);
          el.setAttribute("aria-label", aria);

          const pill = document.createElement("div");
          pill.className =
            "brewscout-marker-pill flex items-center gap-1 rounded-full border border-ink/20 bg-surface px-2.5 py-1 text-xs font-semibold text-ink shadow-xs";

          const dot = document.createElement("span");
          dot.className = `size-1.5 rounded-full shrink-0 ${cafe.openNow ? "bg-open" : "bg-muted/45"}`;

          const label = document.createElement("span");
          label.className = "tabular-nums tracking-tight";
          label.textContent = priceText;

          pill.appendChild(dot);
          pill.appendChild(label);
          el.appendChild(pill);

          const selectCafe = (e: Event) => {
            e.stopPropagation();
            openPopup(cafe);
          };
          el.addEventListener("click", selectCafe);
          el.addEventListener("keydown", (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              selectCafe(e);
            }
          });

          const marker = new maplibre.Marker({ element: el, anchor: "bottom" })
            .setLngLat([cafe.lng, cafe.lat])
            .addTo(map);
          cafeMarkers.set(id, { marker, el, dotEl: dot, priceEl: label });
        }
      };

      const scheduleReconcile = () => {
        if (rafId != null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(reconcileVisibleMarkers);
      };

      map.on("error", () => {
        if (!cancelled && !loaded) setMapError(true);
      });

      map.on("load", () => {
        if (cancelled || !map) return;
        loaded = true;
        if (!contextLost) setMapError(false);

        map.addSource(CLUSTER_SOURCE_ID, {
          type: "geojson",
          data: cafesToGeoJson(validCafes),
          cluster: true,
          clusterMaxZoom: CLUSTER_MAX_ZOOM,
          clusterRadius: CLUSTER_RADIUS,
        });

        map.addLayer({
          id: CLUSTER_LAYER_ID,
          type: "circle",
          source: CLUSTER_SOURCE_ID,
          paint: { "circle-radius": 1, "circle-opacity": 0 },
        });

        const attrib = containerRef.current?.querySelector(".maplibregl-ctrl-attrib");
        attrib?.classList.remove("maplibregl-compact-show");

        map.resize();
        setIsReady(true);
        scheduleReconcile();
      });

      map.on("sourcedata", (e) => {
        if (e.sourceId === CLUSTER_SOURCE_ID && e.isSourceLoaded) scheduleReconcile();
      });
      map.on("moveend", scheduleReconcile);
      map.on("zoomend", scheduleReconcile);
    })();

    return () => {
      cancelled = true;
      if (rafId != null) cancelAnimationFrame(rafId);
      canvasEl?.removeEventListener("webglcontextlost", handleContextLost);
      popupRef.current?.remove();
      popupRef.current = null;
      clearAllMarkers();
      map?.remove();
      mapRef.current = null;
    };
  }, [hasValidCafes, validCafes, retryCount]);

  if (!hasValidCafes) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-sub bg-coord-grid p-6 text-center ${className}`}
        role="region"
        aria-label={ariaLabel}
      >
        <p className="font-mono text-xs uppercase tracking-wider text-muted">14.2550° N, 120.9250° E · Cavite</p>
        <p className="mt-2 font-display text-lg font-semibold text-espresso">Map preview unavailable</p>
        <p className="mt-1 max-w-xs text-xs text-muted">
          Live café pins load once database credentials are connected.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-surface-sub bg-coord-grid ${className}`}>
      <div ref={containerRef} className="size-full" role="region" aria-label={ariaLabel} />

      {!isReady && !mapError && (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-surface-sub/85 bg-coord-grid text-center"
          aria-hidden="true"
        >
          <span className="font-mono text-[11px] uppercase tracking-widest text-muted">
            Loading Cavite price pins
          </span>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-surface-sub p-6 text-center">
          <p className="font-display text-base font-semibold text-espresso">Map preview could not load</p>
          <p className="mt-1 text-xs text-muted">
            WebGL tiles did not initialize in this browser context.
          </p>
          <button
            type="button"
            onClick={() => {
              setMapError(false);
              setIsReady(false);
              setRetryCount((c) => c + 1);
            }}
            className="mt-3 inline-flex min-h-[44px] sm:min-h-[36px] items-center rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink hover:border-espresso/50 cursor-pointer"
          >
            Retry map
          </button>
        </div>
      )}
    </div>
  );
}
