"use client";

import Link from "next/link";
import type { CafeSummary } from "@/lib/cafes";
import { goodFor } from "@/lib/facts";
import { latteFrom } from "@/lib/filters";
import { cafeStatus } from "@/lib/format";
import { SaveButton } from "./SaveButton";
import { useShell } from "./Shell";

/** One café: latte price first, then whether it is open, then what it is good for. */
export function CafeRow({ cafe, where = cafe.city }: { cafe: CafeSummary; where?: string | null }) {
  const { now, setOpened } = useShell();
  const status = cafeStatus(cafe, now);
  const price = latteFrom(cafe);

  return (
    <div className="grid grid-cols-[1fr_44px] items-center pr-3.5 transition-colors hover:bg-wash motion-reduce:transition-none">
      <Link
        href={`/cafe/${cafe.slug}`}
        data-cafe={cafe.slug}
        onClick={() => setOpened(cafe.slug)}
        className="grid min-h-21 min-w-0 grid-cols-[78px_1fr] items-center py-[11px] pl-4 -outline-offset-3 desk:min-h-23 desk:grid-cols-[86px_1fr] desk:py-3.5 desk:pl-6"
      >
        <span
          className={`font-num text-[40px] leading-none font-extrabold tracking-[-0.02em] desk:text-[44px] ${status.open ? "text-cherry" : "text-faint"}`}
        >
          <span className="sr-only">{price == null ? "Latte price not known" : `Latte from ₱${price}`}</span>
          <span aria-hidden>
            <span className="mr-px text-[0.62em]">₱</span>
            {price ?? "?"}
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-lg leading-tight font-bold">{cafe.name}</span>
          <span className={`block text-[15px] ${status.open ? "" : "text-soft"}`}>
            {[status.text, where].filter(Boolean).join(" · ")}
          </span>
          <span className="block truncate text-[15px] text-soft">{goodFor(cafe.tags).slice(0, 4).join(", ")}</span>
        </span>
      </Link>
      <SaveButton id={cafe.id} name={cafe.name} />
    </div>
  );
}
