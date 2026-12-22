"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { CafeSummary } from "@/lib/cafes";
import type { MapView } from "@/lib/pin-map";
import { useNow } from "@/lib/use-now";
import { CafeMap } from "./CafeMap";
import { CafeRow } from "./CafeRow";

type ShellState = {
  cafes: CafeSummary[];
  now: number;
  showOnMap: (view: MapView) => void;
  /** The list as the visitor left it, filters included. */
  homeHref: string;
  setHomeHref: (href: string) => void;
  /** Remembers the last café opened, so focus can follow the visitor in and back out. Returns the previous one. */
  setOpened: (slug: string | null) => string | null;
};

const ShellContext = createContext<ShellState | null>(null);

export function useShell(): ShellState {
  const state = useContext(ShellContext);
  if (!state) throw new Error("useShell must be used inside Shell");
  return state;
}

/** The page beside the map. The map stays in place while pages change. */
export function Shell({ cafes, asOf, children }: { cafes: CafeSummary[]; asOf: number; children: ReactNode }) {
  const now = useNow(asOf);
  const page = useSelectedLayoutSegment() ?? "home";
  const [view, setView] = useState<MapView>(() => ({
    slugs: cafes.map((c) => c.slug),
    current: null,
    from: null,
  }));
  const [peeked, setPeeked] = useState<string | null>(null);
  const [mapOnly, setMapOnly] = useState(false);
  const [homeHref, setHomeHref] = useState("/");
  const openedRef = useRef<string | null>(null);

  const showOnMap = useCallback((next: MapView) => {
    setView(next);
    setPeeked(null);
  }, []);
  const setOpened = useCallback((slug: string | null) => {
    const previous = openedRef.current;
    openedRef.current = slug;
    return previous;
  }, []);

  const state = useMemo(
    () => ({ cafes, now, showOnMap, homeHref, setHomeHref, setOpened }),
    [cafes, now, showOnMap, homeHref, setOpened],
  );
  const peek = peeked !== view.current && cafes.find((c) => c.slug === peeked);

  return (
    <ShellContext value={state}>
      <div
        data-page={page}
        data-map-only={(page === "home" && mapOnly) || undefined}
        className="group/app flex flex-col desk:grid desk:h-dvh desk:grid-cols-[var(--panel)_1fr]"
      >
        <main className="relative z-2 min-h-[70dvh] bg-white pb-18 max-desk:group-data-map-only/app:hidden desk:min-h-0 desk:overflow-y-auto desk:overscroll-contain desk:border-r desk:border-line desk:pb-0">
          {children}
        </main>
        <section
          aria-label="Map of cafés. Every café here is also in the list."
          className="sticky top-0 z-1 -order-1 h-[38dvh] bg-land max-desk:group-data-map-only/app:h-dvh max-desk:group-data-[page=cafe]/app:relative max-desk:group-data-[page=cafe]/app:order-1 max-desk:group-data-[page=cafe]/app:h-[30dvh] desk:order-none desk:h-dvh"
        >
          <CafeMap cafes={cafes} now={now} view={view} selected={peeked ?? view.current} onSelect={setPeeked} />
        </section>
        {peek && (
          <div
            key={peek.slug}
            data-testid="peek"
            className="rise fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-3 z-3 w-[calc(100%-24px)] overflow-hidden rounded-lg bg-white shadow-[0_6px_30px_#1613142e] desk:bottom-5 desk:left-[calc(var(--panel)+20px)] desk:w-[400px]"
          >
            <CafeRow cafe={peek} />
          </div>
        )}
        {page === "home" && (
          <button
            type="button"
            onClick={() => {
              setMapOnly(!mapOnly);
              window.scrollTo(0, 0);
            }}
            className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] left-1/2 z-4 min-h-12 -translate-x-1/2 cursor-pointer rounded-md bg-ink px-6 font-bold text-white shadow-[0_4px_18px_#16131440] desk:hidden"
          >
            {mapOnly ? "List" : "Map"}
          </button>
        )}
      </div>
    </ShellContext>
  );
}
