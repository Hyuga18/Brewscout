import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CafeView } from "@/components/CafeView";
import { getCafeBySlug, getCafes } from "@/lib/cafes";
import { formatPrice } from "@/lib/format";
import { buildCafeStaticParams, isValidCafeSlug } from "@/lib/slug";

export async function generateStaticParams() {
  const cafes = await getCafes();
  return buildCafeStaticParams(cafes);
}

export async function generateMetadata({ params }: PageProps<"/cafe/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidCafeSlug(slug)) return { title: "Café not found" };
  const cafe = await getCafeBySlug(slug);
  if (!cafe) return { title: "Café not found" };

  const price = formatPrice(cafe.priceMin, cafe.priceMax);
  const description =
    cafe.description ?? `Opening hours${price ? `, latte price (${price})` : ""} and directions for ${cafe.name}.`;
  const cover = cafe.photos.find((p) => p.isCover) ?? cafe.photos[0];

  return {
    title: cafe.city ? `${cafe.name}, ${cafe.city}` : cafe.name,
    description,
    openGraph: {
      title: cafe.name,
      description,
      images: cover ? [{ url: cover.url, alt: cafe.name }] : ["/icon-512.png"],
    },
  };
}

export default async function CafePage({ params }: PageProps<"/cafe/[slug]">) {
  const { slug } = await params;
  if (!isValidCafeSlug(slug)) notFound();
  const cafe = await getCafeBySlug(slug);
  if (!cafe) notFound();
  return <CafeView cafe={cafe} />;
}
