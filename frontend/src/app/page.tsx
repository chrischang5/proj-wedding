import type { Metadata } from "next";
import { Parisienne } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { InviteEnvelope } from "./invite/invite-envelope";
import photo from "./proposal-garden.jpg";
import { OurStory } from "./story/our-story";

const parisienne = Parisienne({ subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Chris & Erin",
};

export default function Home() {
  return (
    <main className="flex-1">
      <section className="relative isolate grid min-h-svh grid-rows-[1fr_auto] bg-ink text-paper">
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
        <div className="absolute inset-0 -z-10 bg-sage/15" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/40 via-30% to-transparent to-55%" />

        <div className="min-w-0 place-self-center px-5 pt-8 pb-[20svh] text-center text-shadow-lg text-shadow-ink/40">
          <h1 className={`${parisienne.className} text-[clamp(4.5rem,22vw,8rem)] leading-none wrap-break-word sm:text-[clamp(4.5rem,min(16vw,26svh),13rem)]`}>
            <span className="block sm:inline">Chris</span>{" "}
            <span className="block -translate-y-[0.12em] text-[0.5em] sm:inline sm:translate-y-0 sm:text-[0.75em]">&amp;</span>{" "}
            <span className="block sm:inline">Erin</span>
          </h1>
          <p className="font-serif text-2xl font-semibold sm:text-4xl">
            <time dateTime="2027-08-15">Sunday, August 15, 2027</time>
          </p>
        </div>

        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-5 pb-5 text-center sm:px-10 sm:pb-10">
          <nav aria-label="Wedding">
            <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-x-10">
              <li>
                <Link
                  href="#rsvp"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-paper px-5 font-medium text-ink transition-colors hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper active:translate-y-px sm:min-h-12 sm:px-7"
                >
                  RSVP
                </Link>
              </li>
              <li>
                <Link
                  href="#story"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 font-medium text-paper ring-1 ring-paper/70 transition-colors hover:bg-paper/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper active:translate-y-px sm:min-h-12 sm:px-7"
                >
                  Our Story
                </Link>
              </li>
              <li>
                <Link
                  href="#rsvp"
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 font-medium text-paper ring-1 ring-paper/70 transition-colors hover:bg-paper/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper active:translate-y-px sm:min-h-12 sm:px-7"
                >
                  Gift Registry
                </Link>
              </li>
            </ul>
          </nav>

          <p className="text-xs text-paper/80 sm:text-sm lg:absolute lg:right-10 lg:bottom-10">
            Photo © 2026 Ryan Funk Photography
          </p>
        </div>
      </section>

      <section
        id="rsvp"
        className="flex min-h-svh items-center justify-center bg-linear-to-b from-ink via-sage via-30% to-mint to-60% px-4 py-10"
      >
        <InviteEnvelope />
      </section>

      <OurStory />
    </main>
  );
}
