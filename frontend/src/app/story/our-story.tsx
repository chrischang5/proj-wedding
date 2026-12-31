import Image from "next/image";
import { moments, type Moment } from "./moments";

export function OurStory() {
  return (
    <section
      id="story"
      className="bg-linear-to-b from-mint to-cream to-[32rem] px-5 pt-20 pb-32 sm:px-10 sm:pt-28"
    >
      <div className="mx-auto max-w-4xl">
        <h2 className="min-w-0 font-serif text-5xl font-medium wrap-break-word sm:text-6xl">
          Our story
        </h2>

        <ol className="mt-14 sm:mt-20">
          {moments.map((moment, index) => (
            <li
              key={moment.title}
              className="group grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 sm:gap-x-8"
            >
              <Vine bloom={index === moments.length - 1} />

              <div className="flex flex-col gap-6 pb-20 group-last:pb-0 sm:flex-row sm:items-center sm:gap-12 sm:pb-28">
                {moment.photo && <ArchPhoto photo={moment.photo} />}

                <div className="min-w-0">
                  <time
                    dateTime={moment.dateTime}
                    className="inline-block rounded-full bg-butter px-4 py-1 font-medium"
                  >
                    {moment.date}
                  </time>
                  <h3 className="mt-4 font-serif text-3xl font-medium wrap-break-word sm:text-4xl">
                    {moment.title}
                  </h3>
                  <p className="mt-3 max-w-prose text-lg text-pretty text-moss">
                    {moment.caption}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ArchPhoto({ photo }: { photo: NonNullable<Moment["photo"]> }) {
  const cover = Math.max(1, (photo.src.width / photo.src.height) * (5 / 4));

  return (
    <figure className="w-full max-w-80 sm:w-64 sm:shrink-0">
      <div className="relative aspect-4/5 overflow-hidden rounded-t-full border-4 border-paper bg-mint shadow-md">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={`(min-width: 640px) ${16 * cover}rem, ${20 * cover}rem`}
          placeholder="blur"
          className="object-cover"
        />
      </div>
      {photo.credit && (
        <figcaption className="mt-2 text-sm text-moss">
          {photo.credit}
        </figcaption>
      )}
    </figure>
  );
}

function Vine({ bloom }: { bloom: boolean }) {
  return (
    <div aria-hidden="true" className="relative top-4">
      {bloom ? (
        <svg
          viewBox="-20 -20 40 40"
          className="absolute top-0 left-6 size-12 -translate-1/2"
        >
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cy="-9"
              rx="6.5"
              ry="9"
              transform={`rotate(${angle})`}
              strokeWidth="1"
              className="fill-petal stroke-rose/30"
            />
          ))}
          <circle r="4.5" className="fill-butter" />
        </svg>
      ) : (
        <>
          <svg
            viewBox="0 0 48 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <path
              d="M24 0C36 12 36 38 24 50S12 88 24 100"
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-fern"
            />
          </svg>
          <Leaf className="top-1/4 left-[33px]" />
          <Leaf className="top-3/4 right-[33px] -scale-x-100" />
          <span className="absolute top-0 left-6 size-3.5 -translate-1/2 rounded-full border-2 border-fern bg-butter" />
        </>
      )}
    </div>
  );
}

function Leaf({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`absolute size-6 -translate-y-full ${className}`}
    >
      <path d="M1 23C5 13 14 8 23 9C19 17 10 23 1 23Z" className="fill-fern" />
    </svg>
  );
}
