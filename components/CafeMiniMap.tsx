"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { distanceMeters, formatCoords, isValidCoordinates } from "@/lib/geo";

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const DEFAULT_ZOOM = 15.5;

type Props = {
  name: string;
  lat: number;
  lng: number;
  city: string | null;
};

export function CafeMiniMap({ name, lat, lng, city }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [mapError, setMapError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [hasPanned, setHasPanned] = useState(false);

  const valid = isValidCoordinates(lat, lng);
  const coordsText = formatCoords(lat, lng);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    let loaded = false;
    let map: MapLibreMap | null = null;
    let marker: Marker | null = null;
    let canvasEl: HTMLCanvasElement | null = null;

    const handleContextLost = () => {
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
          center: [lng, lat],
          zoom: DEFAULT_ZOOM,
          minZoom: 10,
          maxZoom: 18,
          scrollZoom: false,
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

      canvasEl = map.getCanvas();
      canvasEl.addEventListener("webglcontextlost", handleContextLost);

      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

      const pinEl = document.createElement("div");
      pinEl.className = "brewscout-marker pointer-events-none";
      pinEl.setAttribute("aria-hidden", "true");

      const pinBadge = document.createElement("div");
      pinBadge.className =
        "flex items-center gap-1.5 rounded-full border-2 border-surface bg-espresso px-2.5 py-1 text-[13px] font-semibold text-paper shadow-md";
      const dot = document.createElement("span");
      dot.className = "size-2 rounded-full bg-brass shrink-0";
      const label = document.createElement("span");
      label.className = "max-w-[160px] truncate";
      label.textContent = name;
      pinBadge.appendChild(dot);
      pinBadge.appendChild(label);
      pinEl.appendChild(pinBadge);

      marker = new maplibre.Marker({ element: pinEl, anchor: "bottom" })
        .setLngLat([lng, lat])
        .addTo(map);

      map.on("error", () => {
        if (!cancelled && !loaded) {
          setMapError(true);
        }
      });

      map.on("moveend", () => {
        if (cancelled || !map) return;
        const center = map.getCenter();
        const drifted = distanceMeters({ lat, lng }, { lat: center.lat, lng: center.lng }) > 60;
        const zoomChanged = Math.abs(map.getZoom() - DEFAULT_ZOOM) > 0.75;
        setHasPanned(drifted || zoomChanged);
      });

      map.on("load", () => {
        if (cancelled || !map) return;
        loaded = true;
        map.resize();
        // Keep compact attribution collapsed initially on the small preview canvas (expandable via the (i) toggle)
        const attrib = containerRef.current?.querySelector(".maplibregl-ctrl-attrib");
        attrib?.classList.remove("maplibregl-compact-show");
      });

      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      canvasEl?.removeEventListener("webglcontextlost", handleContextLost);
      marker?.remove();
      map?.remove();
      mapRef.current = null;
    };
  }, [lat, lng, name, valid, retryCount]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.easeTo({
      center: [lng, lat],
      zoom: DEFAULT_ZOOM,
      duration: reducedMotion ? 0 : 350,
      essential: true,
    });
    setHasPanned(false);
  };

  if (!valid) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center rounded-xl border border-line bg-surface-sub p-4 text-center">
        <p className="text-[13px] font-medium text-ink">{city ? `${city}, Cavite` : "Cavite"}</p>
        <p className="mt-1 text-[13px] text-muted">Pin coordinates are being verified.</p>
      </div>
    );
  }

  return (
    <div className="relative h-52 w-full overflow-hidden rounded-xl border border-line bg-surface-sub">
      <div
        ref={containerRef}
        className="size-full"
        role="region"
        aria-label={`Map showing location of ${name}`}
      />

      {hasPanned && !mapError && (
        <button
          type="button"
          onClick={handleRecenter}
          className="absolute bottom-2.5 left-2.5 z-10 inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 py-1.5 text-[13px] font-semibold text-espresso shadow-xs backdrop-blur-xs transition-colors hover:border-espresso/40 hover:bg-surface active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <svg
            className="size-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
          </svg>
          <span>Recenter pin</span>
        </button>
      )}

      {mapError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-surface-sub p-4 text-center">
          <p className="text-sm font-semibold text-ink">Map preview unavailable</p>
          {coordsText && (
            <p className="mt-1 text-[13px] text-muted tabular-nums">{coordsText}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMapError(false);
                setHasPanned(false);
                setRetryCount((c) => c + 1);
              }}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-ink hover:border-ink/40 cursor-pointer"
            >
              Retry map
            </button>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center rounded-full bg-espresso px-3.5 py-1.5 text-[13px] font-semibold text-paper hover:bg-ink"
            >
              Open in Google Maps
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
