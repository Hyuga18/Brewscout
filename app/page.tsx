import { Suspense } from "react";
import { CafeList, CafeListFromUrl } from "@/components/CafeList";
import { NO_FILTERS } from "@/lib/filters";

export default function HomePage() {
  return (
    // Filters come from the address bar, so the prerendered page is the full list.
    <Suspense fallback={<CafeList filters={NO_FILTERS} />}>
      <CafeListFromUrl />
    </Suspense>
  );
}
