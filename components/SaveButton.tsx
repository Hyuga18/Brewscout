"use client";

import { useScoutlist } from "@/lib/scoutlist";

/** Keeps a café in this browser's saved list. */
export function SaveButton({ id, name, large = false }: { id: string; name: string; large?: boolean }) {
  const { isSaved, toggle } = useScoutlist();
  const saved = isSaved(id);

  if (large) {
    return (
      <button type="button" aria-pressed={saved} onClick={() => toggle(id)} className="chip min-h-13">
        {saved ? "Saved" : "Save"}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${name}`}
      onClick={() => toggle(id)}
      className="group/save grid size-11 cursor-pointer place-items-center"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-5 fill-none stroke-ink stroke-2 group-aria-pressed/save:fill-cherry group-aria-pressed/save:stroke-cherry"
      >
        <path d="M6 3h12v18l-6-5-6 5z" />
      </svg>
    </button>
  );
}
