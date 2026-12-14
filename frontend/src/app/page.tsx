import type { Metadata } from "next";
import { Borel } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import photo from "./proposal-garden.jpg";

const borel = Borel({ subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Chris & Erin",
};

export default function Home() {
  return (
    <main className="relative isolate flex min-h-svh flex-1 flex-col justify-end bg-ink text-paper">
      <Image
        src={photo}
        alt="Chris and Erin kissing in a hillside garden of evergreens, rocks and autumn shrubs"
        fill
        sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        placeholder="blur"
        loading="eager"
        fetchPriority="high"
        className="-z-10 object-cover"
        style={{ objectPosition: "50% 60%" }}
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink/85 via-ink/40 via-30% to-transparent to-55% sm:bg-linear-to-tr" />

      <div className="mx-auto w-full max-w-7xl px-5 pb-5 sm:px-10 sm:pb-10">
        <h1 className={`${borel.className} text-[clamp(3.5rem,10vw,9rem)] leading-none wrap-break-word text-shadow-lg text-shadow-ink/30`}>
          Chris
          <br />
          &amp; Erin
        </h1>

        <nav aria-label="Wedding" className="mt-4 sm:mt-2">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:gap-x-10">
            <li>
              <Link
                href="/invite"
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-paper px-5 font-medium text-ink transition-colors hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper active:translate-y-px sm:min-h-12 sm:px-7"
              >
                Invitation
              </Link>
            </li>
            <li className="leading-tight">
              Our story{" "}
              <span className="block text-sm text-paper/75">coming soon</span>
            </li>
            <li className="leading-tight">
              Registry{" "}
              <span className="block text-sm text-paper/75">coming soon</span>
            </li>
          </ul>
        </nav>

        <p className="mt-4 text-xs text-paper/80 sm:mt-10 sm:text-sm">
          Photo © 2026 Ryan Funk Photography
        </p>
      </div>
    </main>
  );
}
