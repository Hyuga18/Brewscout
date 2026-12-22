"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 10_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** The current minute. The server and first paint use `asOf` (when the page was cached), then the visitor's clock takes over. */
export const useNow = (asOf: number) => useSyncExternalStore(subscribe, thisMinute, () => asOf);
