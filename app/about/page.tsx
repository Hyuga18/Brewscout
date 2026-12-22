import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "Why Brewscout exists, where its café details come from, and how it is built.",
};

export default function AboutPage() {
  return (
    <div className="pb-8">
      <header className="flex items-center justify-between px-4 pt-3.5 desk:px-6">
        <Link href="/" className="flex min-h-11 items-center font-num text-3xl leading-none font-extrabold text-cherry">
          Brewscout
        </Link>
        <Link href="/" className="flex min-h-11 items-center font-semibold">
          Back to map
        </Link>
      </header>
      <div className="flex max-w-[60ch] flex-col gap-3 px-4 desk:px-6">
        <h1 className="title mt-2 mb-1 desk:mt-3.5">Cavite cafés by what matters before you drive</h1>
        <p>
          Is it open? What does a latte cost? Can I work there? Maps apps bury those answers in reviews, so Brewscout
          puts them first.
        </p>
        <p>
          The first 50 cafés were researched online, and each one shows when it was last checked. Visits come next,
          starting with Tagaytay.
        </p>
        <h2 className="mt-4.5 font-num text-[28px] leading-none font-extrabold">How it&apos;s built</h2>
        <p>
          Next.js, Supabase with PostGIS, and MapLibre with OpenStreetMap data. Made by Meinard Ga.{" "}
          <a
            href="https://github.com/Hyuga18/Brewscout"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            See the code on GitHub
          </a>
          .
        </p>
      </div>
    </div>
  );
}
