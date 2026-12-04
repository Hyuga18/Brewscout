import type { Metadata } from "next";
import { FieldGuidesSection } from "@/components/landing/FieldGuidesSection";
import { GazetteerHero } from "@/components/landing/GazetteerHero";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { MethodAndPlatesSection } from "@/components/landing/MethodAndPlatesSection";
import { TownIndexSection } from "@/components/landing/TownIndexSection";
import { getCafes } from "@/lib/cafes";
import { buildLandingData } from "@/lib/landing-data";

export const metadata: Metadata = {
  title: "Brewscout · Cavite Coffee Gazetteer",
  description:
    "An independent spatial directory of verified specialty cafés across Cavite, Philippines, with live latte price pins, entrance coordinates, and Asia/Manila opening hours.",
};

export default async function HomePage() {
  const cafes = await getCafes();
  const { stats, elevationBands, quickJumps, featuredCafes } = buildLandingData(cafes);

  return (
    <div className="flex min-h-full flex-col overflow-x-clip">
      <GazetteerHero cafes={cafes} stats={stats} quickJumps={quickJumps} />
      <TownIndexSection elevationBands={elevationBands} hasLiveData={stats.totalCafes > 0} />
      <FieldGuidesSection totalCafes={stats.totalCafes} />
      <MethodAndPlatesSection featuredCafes={featuredCafes} />
      <LandingFooter />
    </div>
  );
}
