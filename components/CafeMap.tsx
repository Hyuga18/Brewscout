"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { CafeSummary } from "@/lib/cafes";
import { createPinMap, type MapView, type PinMap } from "@/lib/pin-map";

type Props = {
  cafes: CafeSummary[];
  now: number;
  view: MapView;
  selected: string | null;
  onSelect: (slug: string | null) => void;
};

export function CafeMap({ cafes, now, view, selected, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<PinMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let created: PinMap | undefined;
    import("maplibre-gl")
      .then((maplibre) => {
        if (cancelled || !boxRef.current) return;
        created = createPinMap(maplibre, boxRef.current, cafes, onSelect);
        setMap(created);
      })
      .catch((error) => {
        console.warn("The map could not start:", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      created?.remove();
      setMap(null);
    };
  }, [cafes, onSelect, attempt]);

  useEffect(() => map?.setTime(now), [map, now]);
  useEffect(() => map?.select(selected), [map, selected]);
  useEffect(() => map?.show(view), [map, view]);

  return (
    <>
      <div ref={boxRef} className="size-full" />
      {failed && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-6 text-center">
          <p>The map could not load. Every café is in the list.</p>
          <button
            type="button"
            className="chip"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
    </>
  );
}
