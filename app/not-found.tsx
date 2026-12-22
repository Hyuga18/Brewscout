import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Café not found" };

export default function NotFound() {
  return (
    <div className="px-4 py-8 desk:px-6">
      <h1 className="title">Café not found</h1>
      <p className="mt-3 mb-5">It may have closed or moved. The rest are on the map.</p>
      <Link href="/" className="chip inline-flex items-center">
        See all cafés
      </Link>
    </div>
  );
}
