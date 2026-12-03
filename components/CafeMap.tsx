"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { GeoJSONSource, Map as MapLibreMap, Marker, Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CafeSummary } from "@/lib/cafes";
import { cafesToGeoJson, distanceMeters, isValidCoordinates, type LatLng } from "@/lib/geo";

// Free OpenStreetMap-based vector tiles, no API key: https://openfreemap.org
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const CAVITE_CENTER: [number, number] = [120.9, 14.25];
const CAVITE_VIEW = { center: CAVITE_CENTER, zoom: 9.8 };

const CLUSTER_SOURCE_ID = "brewscout-cafes";
const CLUSTER_LAYER_ID = "brewscout-cafes-index";
const CLUSTER_MAX_ZOOM = 13;
const CLUSTER_RADIUS = 52;

type CafeMarkerEntry = {
  marker: Marker;
  el: HTMLDivElement;
  dotEl: HTMLSpanElement;
  priceEl: HTMLSpanElement;
};

type ClusterMarkerEntry = {
  marker: Marker;
  el: HTMLDivElement;
  badgeEl: HTMLDivElement;
  coords: [number, number];
};

type Props = {
  cafes: CafeSummary[];
  selectedId: string | null;
  hoveredId?: string | null;
  userLocation: LatLng | null;
  onSelect: (id: string) => void;
};

export function CafeMap({ cafes, selectedId, hoveredId, userLocation, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreRef = useRef<typeof import("maplibre-gl") | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const cafeMarkersRef = useRef<Map<string, CafeMarkerEntry>>(new Map());
  const clusterMarkersRef = useRef<Map<number, ClusterMarkerEntry>>(new Map());
  const userMarkerRef = useRef<Marker | null>(null);
  const reconcileRef = useRef<(() => void) | null>(null);
  const readyRef = useRef(false);
  const isProgrammaticCloseRef = useRef(false);
  const prevSelectedIdRef = useRef<string | null>(null);
  const prevHoveredIdRef = useRef<string | null | undefined>(null);
  const router = useRouter();

  const [mapError, setMapError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isMapReady, setIsMapReady] = useState(false);

  const latest = useRef({ cafes, selectedId, hoveredId, userLocation, onSelect, router });
  useEffect(() => {
    latest.current = { cafes, selectedId, hoveredId, userLocation, onSelect, router };
  });

  // Keep map container dimensions in sync with MapLibre canvas
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let lastW = el.clientWidth;
    let lastH = el.clientHeight;
    let rafId: number | null = null;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        const h = Math.round(entry.contentRect.height);
        if (w !== lastW || h !== lastH) {
          lastW = w;
          lastH = h;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(() => {
            mapRef.current?.resize();
          });
        }
      }
    });

    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Initialize MapLibre with native GeoJSON clustering
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;
    let rafReconcileId: number | null = null;
    const cafeMarkers = cafeMarkersRef.current;
    const clusterMarkers = clusterMarkersRef.current;

    (async () => {
      let maplibre: typeof import("maplibre-gl");
      try {
        maplibre = await import("maplibre-gl");
      } catch (err) {
        console.warn("Failed to load MapLibre module:", err);
        if (!cancelled) setMapError(true);
        return;
      }
      if (cancelled || !containerRef.current) return;
      maplibreRef.current = maplibre;
      maplibre.setWorkerUrl("/maplibre-gl-worker.mjs");

      try {
        map = new maplibre.Map({
          container: containerRef.current,
          style: STYLE_URL,
          minZoom: 8.5,
          maxZoom: 18,
          scrollZoom: true,
          fadeDuration: 0,
          renderWorldCopies: false,
          maxPitch: 0,
          dragRotate: false,
          touchPitch: false,
          attributionControl: { compact: true },
          ...CAVITE_VIEW,
        });
      } catch (err) {
        console.warn("Failed to initialize MapLibre WebGL context:", err);
        setMapError(true);
        return;
      }

      map.scrollZoom.setWheelZoomRate(1 / 600);
      map.scrollZoom.setZoomRate(1 / 100);
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

      const popup = new maplibre.Popup({
        closeButton: true,
        focusAfterOpen: false,
        offset: 14,
        maxWidth: "280px",
      });

      popup.on("close", () => {
        if (!isProgrammaticCloseRef.current) {
          latest.current.onSelect("");
        }
      });

      popupRef.current = popup;
      mapRef.current = map;

      const runReconcile = () => {
        if (cancelled || !map || !readyRef.current) return;
        reconcileClusteredMarkers(
          map,
          maplibre,
          latest.current.cafes,
          latest.current.selectedId,
          latest.current.hoveredId ?? null,
          cafeMarkers,
          clusterMarkers,
          (id) => latest.current.onSelect(id),
          () => !cancelled && mapRef.current === map,
        );
      };

      const scheduleReconcile = () => {
        if (cancelled || rafReconcileId !== null) return;
        rafReconcileId = requestAnimationFrame(() => {
          rafReconcileId = null;
          runReconcile();
        });
      };

      reconcileRef.current = scheduleReconcile;

      map.on("error", (e) => {
        if (e.error && !readyRef.current) {
          console.warn("Map tile load warning:", e.error);
        }
      });

      map.on("load", () => {
        if (cancelled || !map) return;
        map.resize();

        map.addSource(CLUSTER_SOURCE_ID, {
          type: "geojson",
          data: cafesToGeoJson(latest.current.cafes),
          cluster: true,
          clusterMaxZoom: CLUSTER_MAX_ZOOM,
          clusterRadius: CLUSTER_RADIUS,
        });

        // Hidden layer activates MapLibre's internal cluster tile index for querySourceFeatures
        map.addLayer({
          id: CLUSTER_LAYER_ID,
          type: "circle",
          source: CLUSTER_SOURCE_ID,
          paint: {
            "circle-radius": 1,
            "circle-opacity": 0,
          },
        });

        readyRef.current = true;
        setIsMapReady(true);

        map.on("sourcedata", (ev) => {
          if (ev.sourceId === CLUSTER_SOURCE_ID && ev.isSourceLoaded) {
            scheduleReconcile();
          }
        });
        map.on("moveend", scheduleReconcile);
        map.on("zoomend", scheduleReconcile);
        map.on("idle", scheduleReconcile);

        syncUserLocation(map, maplibre, latest.current.userLocation, userMarkerRef);
        if (latest.current.selectedId) {
          prevSelectedIdRef.current = null;
        } else {
          fitTo(map, latest.current.cafes, latest.current.userLocation, false);
        }
        scheduleReconcile();
      });
    })();

    return () => {
      cancelled = true;
      readyRef.current = false;
      reconcileRef.current = null;
      if (rafReconcileId !== null) cancelAnimationFrame(rafReconcileId);
      setIsMapReady(false);
      cafeMarkers.forEach(({ marker }) => marker.remove());
      cafeMarkers.clear();
      clusterMarkers.forEach(({ marker }) => marker.remove());
      clusterMarkers.clear();
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      popupRef.current?.remove();
      popupRef.current = null;
      map?.remove();
      mapRef.current = null;
    };
  }, [retryCount]);

  // Update GeoJSON source and viewport bounds when filtered cafes or user location change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const source = map.getSource(CLUSTER_SOURCE_ID) as GeoJSONSource | undefined;
    if (source) {
      source.setData(cafesToGeoJson(cafes));
    }
    fitTo(map, cafes, userLocation, true);
    reconcileRef.current?.();
  }, [cafes, userLocation]);

  // Update Selection & Smooth Viewport-Aware Camera Fly-To (unclusters selected cafe automatically)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !popupRef.current) return;

    const prevId = prevSelectedIdRef.current;
    if (prevId && prevId !== selectedId) {
      const prevEntry = cafeMarkersRef.current.get(prevId);
      if (prevEntry) {
        prevEntry.el.classList.remove("marker-selected");
        prevEntry.el.style.zIndex = "10";
      }
    }

    const isNewSelection = prevId !== selectedId;
    if (selectedId) {
      const currEntry = cafeMarkersRef.current.get(selectedId);
      if (currEntry) {
        currEntry.el.classList.add("marker-selected");
        currEntry.el.style.zIndex = "45";
      }
    }
    prevSelectedIdRef.current = selectedId;

    // Reconcile on both selection (force-mount pin inside cluster) and deselection (re-absorb into cluster)
    if (isNewSelection) {
      reconcileRef.current?.();
    }

    const cafe = cafes.find((c) => c.id === selectedId);
    if (!cafe || !isValidCoordinates(cafe.lat, cafe.lng)) {
      isProgrammaticCloseRef.current = true;
      popupRef.current.remove();
      isProgrammaticCloseRef.current = false;
      return;
    }

    if (isNewSelection) {
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      map.easeTo({
        center: [cafe.lng, cafe.lat],
        zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 1.2),
        duration: reducedMotion ? 0 : 480,
        padding: {
          left: 32,
          bottom: !isDesktop ? 160 : 32,
          top: 32,
          right: 32,
        },
        essential: true,
      });
    }

    // Rich popup micro-card with DOM construction (Zero innerHTML XSS vector)
    const popupEl = document.createElement("div");
    popupEl.className = "p-3 font-sans";

    const headerRow = document.createElement("div");
    headerRow.className = "flex items-center gap-1.5 mb-1";

    const badge = document.createElement("span");
    badge.className = `inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${
      cafe.openNow ? "bg-open-bg text-open" : "bg-surface-sub text-muted"
    }`;
    const badgeDot = document.createElement("span");
    badgeDot.className = `size-1.5 rounded-full ${cafe.openNow ? "bg-open" : "bg-muted/60"}`;
    badge.appendChild(badgeDot);
    badge.appendChild(document.createTextNode(cafe.openNow ? "Open now" : "Closed"));
    headerRow.appendChild(badge);

    if (cafe.priceMin) {
      const priceBadge = document.createElement("span");
      priceBadge.className = "text-[12px] font-medium text-muted tabular-nums";
      priceBadge.textContent = `Latte from ₱${cafe.priceMin}`;
      headerRow.appendChild(priceBadge);
    }

    const title = document.createElement("h4");
    title.className = "font-display font-semibold text-ink text-[15px] leading-snug";
    title.textContent = cafe.name;

    const city = document.createElement("p");
    city.className = "text-[13px] text-muted mt-0.5";
    city.textContent = cafe.city ?? "Cavite";

    const link = document.createElement("a");
    link.href = `/cafe/${cafe.slug}`;
    link.className =
      "mt-2.5 flex min-h-[40px] w-full items-center justify-center rounded-xl bg-espresso px-3 py-1.5 text-center text-[13px] font-semibold text-paper shadow-2xs hover:bg-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";
    link.textContent = "View Dossier →";
    link.addEventListener("click", (e) => {
      e.preventDefault();
      latest.current.router.push(`/cafe/${cafe.slug}`);
    });

    popupEl.appendChild(headerRow);
    popupEl.appendChild(title);
    popupEl.appendChild(city);
    popupEl.appendChild(link);

    popupRef.current.setLngLat([cafe.lng, cafe.lat]).setDOMContent(popupEl).addTo(map);
  }, [selectedId, isMapReady, cafes]);

  // Update hover highlight (O(1), zero camera movement)
  useEffect(() => {
    const prevId = prevHoveredIdRef.current;
    if (prevId && prevId !== hoveredId && prevId !== selectedId) {
      const prevEntry = cafeMarkersRef.current.get(prevId);
      if (prevEntry) {
        prevEntry.el.classList.remove("marker-hovered");
        prevEntry.el.style.zIndex = "10";
      }
    }

    if (hoveredId && hoveredId !== selectedId) {
      const currEntry = cafeMarkersRef.current.get(hoveredId);
      if (currEntry) {
        currEntry.el.classList.add("marker-hovered");
        currEntry.el.style.zIndex = "35";
      }
    }
    prevHoveredIdRef.current = hoveredId;
  }, [hoveredId, selectedId]);

  // Update user location pin
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = maplibreRef.current;
    if (!map || !maplibre || !readyRef.current) return;
    syncUserLocation(map, maplibre, userLocation, userMarkerRef);
  }, [userLocation]);

  return (
    <div style={{ height: "100%" }} className="relative size-full flex-1 flex flex-col min-h-[300px] lg:min-h-0">
      <div
        ref={containerRef}
        style={{ height: "100%" }}
        className="size-full flex-1"
        aria-label="Map of cafés"
        role="region"
      />
      {mapError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-paper/95 p-4 text-center z-20">
          <p className="text-sm font-semibold text-ink">Unable to load map tiles.</p>
          <p className="text-[13px] text-muted mt-1">
            Check your network connection to view map tiles.
          </p>
          <button
            type="button"
            onClick={() => {
              setMapError(false);
              setRetryCount((c) => c + 1);
            }}
            className="mt-3 min-h-[44px] rounded-full bg-espresso px-5 py-2 text-[13px] font-semibold text-paper cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}

/** Reconciles native MapLibre GeoJSON clusters and unclustered price pills into HTML markers. */
function reconcileClusteredMarkers(
  map: MapLibreMap,
  maplibre: typeof import("maplibre-gl"),
  cafes: CafeSummary[],
  selectedId: string | null,
  hoveredId: string | null,
  cafeMarkers: Map<string, CafeMarkerEntry>,
  clusterMarkers: Map<number, ClusterMarkerEntry>,
  onSelect: (id: string) => void,
  isAlive: () => boolean,
) {
  if (!map.getSource(CLUSTER_SOURCE_ID)) return;

  const cafesById = new Map(cafes.map((c) => [c.id, c]));
  const bounds = map.getBounds();
  const features = map.querySourceFeatures(CLUSTER_SOURCE_ID);

  // Deduplicate tile-boundary duplicates strictly by cluster_id
  const nextClusters = new Map<
    number,
    { clusterId: number; count: number; coords: [number, number] }
  >();
  const nextCafes = new Map<string, CafeSummary>();

  for (const feature of features) {
    if (feature.geometry.type !== "Point") continue;
    const coords = feature.geometry.coordinates as [number, number];
    if (!bounds.contains(coords)) continue;
    const props = feature.properties ?? {};

    if (props.cluster) {
      const clusterId = Number(props.cluster_id);
      const count = Number(props.point_count);
      if (Number.isFinite(clusterId) && Number.isFinite(count) && !nextClusters.has(clusterId)) {
        nextClusters.set(clusterId, { clusterId, count, coords });
      }
    } else if (typeof props.id === "string") {
      const cafe = cafesById.get(props.id);
      if (cafe) {
        nextCafes.set(cafe.id, cafe);
      }
    }
  }

  // Ensure selectedId stays mounted as an individual pin while zooming in from a cluster
  if (selectedId && !nextCafes.has(selectedId)) {
    const selectedCafe = cafesById.get(selectedId);
    if (selectedCafe && isValidCoordinates(selectedCafe.lat, selectedCafe.lng)) {
      nextCafes.set(selectedCafe.id, selectedCafe);
    }
  }

  // 1. Remove stale cluster markers
  clusterMarkers.forEach((entry, clusterId) => {
    if (!nextClusters.has(clusterId)) {
      entry.marker.remove();
      clusterMarkers.delete(clusterId);
    }
  });

  // 2. Add or update cluster markers in-place by clusterId (44x44px hit box around crisp 34px badge)
  nextClusters.forEach(({ clusterId, count, coords }) => {
    const ariaLabel = `Cluster of ${count} cafés. Activate to zoom in.`;
    const existing = clusterMarkers.get(clusterId);
    if (existing) {
      existing.coords = coords;
      existing.marker.setLngLat(coords);
      existing.badgeEl.textContent = String(count);
      existing.el.setAttribute("data-cluster-count", String(count));
      existing.el.setAttribute("aria-label", ariaLabel);
      return;
    }

    const el = document.createElement("div");
    el.className = "brewscout-marker brewscout-cluster-marker z-20 flex size-11 items-center justify-center";
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("data-marker-type", "cluster");
    el.setAttribute("data-cluster-count", String(count));
    el.setAttribute("aria-label", ariaLabel);

    const badge = document.createElement("div");
    badge.className =
      "brewscout-cluster-badge flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border-2 border-surface bg-espresso px-2.5 py-1 text-[13px] font-semibold text-paper shadow-sm tabular-nums";
    badge.textContent = String(count);
    el.appendChild(badge);

    const entry: ClusterMarkerEntry = {
      marker: new maplibre.Marker({ element: el, anchor: "center" }).setLngLat(coords),
      el,
      badgeEl: badge,
      coords,
    };

    const expandCluster = async (e: Event) => {
      e.stopPropagation();
      if (!isAlive()) return;
      const source = map.getSource(CLUSTER_SOURCE_ID) as GeoJSONSource | undefined;
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      let targetZoom = Math.min(map.getZoom() + 2, 16);
      if (source) {
        try {
          const expansionZoom = await source.getClusterExpansionZoom(clusterId);
          if (!isAlive() || !map.getSource(CLUSTER_SOURCE_ID)) return;
          targetZoom = Math.min(Math.max(expansionZoom + 0.5, map.getZoom() + 1.5), 16);
        } catch {
          if (!isAlive()) return;
        }
      }

      if (!isAlive()) return;
      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
      map.easeTo({
        center: entry.coords,
        zoom: targetZoom,
        padding: {
          left: 24,
          right: 24,
          top: 24,
          bottom: !isDesktop ? 160 : 24,
        },
        duration: reducedMotion ? 0 : 420,
        essential: true,
      });
    };

    el.addEventListener("click", expandCluster);
    el.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        void expandCluster(e);
      }
    });

    entry.marker.addTo(map);
    clusterMarkers.set(clusterId, entry);
  });

  // 3. Remove stale café markers
  cafeMarkers.forEach(({ marker }, id) => {
    if (!nextCafes.has(id)) {
      marker.remove();
      cafeMarkers.delete(id);
    }
  });

  // 4. Add or update café price markers (keeps open/closed dots & prices fresh)
  nextCafes.forEach((cafe, id) => {
    const priceText = cafe.priceMin ? `₱${cafe.priceMin}` : "Café";
    const ariaLabel = `${cafe.name}, ${cafe.city ?? "Cavite"}. ${cafe.openNow ? "Open now" : "Closed"}. ${cafe.priceMin ? `Latte ₱${cafe.priceMin}. ` : ""}Select to view details.`;
    const existing = cafeMarkers.get(id);

    if (existing) {
      existing.dotEl.className = `size-1.5 rounded-full shrink-0 ${cafe.openNow ? "bg-open" : "bg-muted/50"}`;
      existing.priceEl.textContent = priceText;
      existing.el.setAttribute("aria-label", ariaLabel);
      syncMarkerStateClasses(existing.el, id, selectedId, hoveredId);
      return;
    }

    const el = document.createElement("div");
    el.className = "brewscout-marker brewscout-cafe-marker z-10";
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("data-marker-type", "cafe");
    el.setAttribute("data-cafe-id", cafe.id);
    el.setAttribute("aria-label", ariaLabel);

    const pill = document.createElement("div");
    pill.className =
      "brewscout-marker-pill flex items-center gap-1 rounded-full border border-ink/15 bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink shadow-xs";

    const dot = document.createElement("span");
    dot.className = `size-1.5 rounded-full shrink-0 ${cafe.openNow ? "bg-open" : "bg-muted/50"}`;

    const priceSpan = document.createElement("span");
    priceSpan.className = "tabular-nums tracking-tight";
    priceSpan.textContent = priceText;

    pill.appendChild(dot);
    pill.appendChild(priceSpan);
    el.appendChild(pill);

    syncMarkerStateClasses(el, id, selectedId, hoveredId);

    const handleSelect = (e: Event) => {
      e.stopPropagation();
      onSelect(cafe.id);
    };

    el.addEventListener("click", handleSelect);
    el.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSelect(e);
      }
    });

    const marker = new maplibre.Marker({ element: el, anchor: "bottom" })
      .setLngLat([cafe.lng, cafe.lat])
      .addTo(map);

    cafeMarkers.set(id, { marker, el, dotEl: dot, priceEl: priceSpan });
  });
}

function syncMarkerStateClasses(
  el: HTMLDivElement,
  id: string,
  selectedId: string | null,
  hoveredId: string | null,
) {
  if (id === selectedId) {
    el.classList.add("marker-selected");
    el.classList.remove("marker-hovered");
    el.style.zIndex = "45";
  } else if (id === hoveredId) {
    el.classList.remove("marker-selected");
    el.classList.add("marker-hovered");
    el.style.zIndex = "35";
  } else {
    el.classList.remove("marker-selected", "marker-hovered");
    el.style.zIndex = "10";
  }
}

function syncUserLocation(
  map: MapLibreMap,
  maplibre: typeof import("maplibre-gl"),
  location: LatLng | null,
  userMarkerRef: RefObject<Marker | null>,
) {
  if (!location || !isValidCoordinates(location.lat, location.lng)) {
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    return;
  }

  if (userMarkerRef.current) {
    userMarkerRef.current.setLngLat([location.lng, location.lat]);
    return;
  }

  const el = document.createElement("div");
  el.className = "brewscout-marker relative flex items-center justify-center size-6";

  const ping = document.createElement("span");
  ping.className =
    "absolute inline-flex size-full animate-ping rounded-full bg-blue-400 opacity-75 motion-reduce:hidden";

  const core = document.createElement("span");
  core.className =
    "relative inline-flex size-3.5 rounded-full border-2 border-white bg-blue-600 shadow-sm";

  el.appendChild(ping);
  el.appendChild(core);

  const marker = new maplibre.Marker({ element: el })
    .setLngLat([location.lng, location.lat])
    .addTo(map);
  userMarkerRef.current = marker;
}

function fitTo(map: MapLibreMap, cafes: CafeSummary[], location: LatLng | null, animate: boolean) {
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shouldAnimate = animate && !reducedMotion;

  const validCafes = cafes.filter((c) => isValidCoordinates(c.lat, c.lng));

  if (validCafes.length === 0) {
    map.easeTo({
      center: CAVITE_CENTER,
      zoom: CAVITE_VIEW.zoom,
      duration: shouldAnimate ? 500 : 0,
    });
    return;
  }

  const points = validCafes.map((c) => [c.lng, c.lat] as [number, number]);

  if (location && isValidCoordinates(location.lat, location.lng)) {
    const distFromCavite = distanceMeters(location, {
      lat: CAVITE_CENTER[1],
      lng: CAVITE_CENTER[0],
    });
    if (distFromCavite <= 150_000) {
      points.push([location.lng, location.lat]);
    }
  }

  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;

  map.fitBounds(
    [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
    {
      padding: {
        left: 40,
        right: 40,
        top: 48,
        bottom: !isDesktop ? 180 : 48,
      },
      maxZoom: 13.5,
      animate: shouldAnimate,
      duration: shouldAnimate ? 500 : 0,
    },
  );
}
