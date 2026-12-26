"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { RegistryItem } from "@/lib/api";

type Compare = (a: RegistryItem, b: RegistryItem) => number;

const asListed: Compare = () => 0;

function byPrice(direction: 1 | -1): Compare {
  return (a, b) =>
    Number(!price(a)) - Number(!price(b)) ||
    direction * (Number(a.price_cad) - Number(b.price_cad));
}

const SORTS = {
  name: { label: "Name, A to Z", compare: asListed },
  "price-asc": { label: "Price, low to high", compare: byPrice(1) },
  "price-desc": { label: "Price, high to low", compare: byPrice(-1) },
} satisfies Record<string, { label: string; compare: Compare }>;

const FILTERS = {
  all: {
    label: "All gifts",
    test: () => true,
    empty: "",
  },
  available: {
    label: "Available",
    test: (item) => !item.claimed,
    empty: "Every gift has been claimed.",
  },
  mine: {
    label: "Claimed by you",
    test: (item) => item.claimed_by_me,
    empty: "You haven’t claimed a gift yet.",
  },
  others: {
    label: "Claimed by others",
    test: (item) => item.claimed && !item.claimed_by_me,
    empty: "No one else has claimed a gift yet.",
  },
} satisfies Record<
  string,
  { label: string; test: (item: RegistryItem) => boolean; empty: string }
>;

const cad = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

function price(item: RegistryItem) {
  const amount = Number(item.price_cad);
  return amount > 0 ? cad.format(amount) : null;
}

function storeName(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function option<T extends string>(
  options: Record<T, unknown>,
  value: string | null,
  fallback: T,
): T {
  return value !== null && Object.hasOwn(options, value)
    ? (value as T)
    : fallback;
}

const selectClass =
  "mt-1 w-full rounded-lg border border-moss/60 bg-paper px-3 py-2.5 transition-colors hover:bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss";

export function Registry({ items }: { items: RegistryItem[] }) {
  const searchParams = useSearchParams();
  const [sort, setSort] = useState(() =>
    option(SORTS, searchParams.get("sort"), "name"),
  );
  const [filter, setFilter] = useState(() =>
    option(FILTERS, searchParams.get("show"), "all"),
  );
  const count = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const url = new URL(location.href);
    if (sort === "name") url.searchParams.delete("sort");
    else url.searchParams.set("sort", sort);
    if (filter === "all") url.searchParams.delete("show");
    else url.searchParams.set("show", filter);
    if (url.href !== location.href) history.replaceState(null, "", url);
  }, [sort, filter]);

  if (items.length === 0) {
    return (
      <p className="mt-8 border-t border-fern/50 pt-6 text-moss">
        There&rsquo;s nothing on the registry yet. Please check back closer to
        the wedding.
      </p>
    );
  }

  const shown = items.filter(FILTERS[filter].test).sort(SORTS[sort].compare);
  const total = `${items.length} ${items.length === 1 ? "gift" : "gifts"}`;

  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm text-moss">
          Sort by
          <select
            value={sort}
            onChange={(event) =>
              setSort(option(SORTS, event.target.value, "name"))
            }
            className={`${selectClass} text-base text-ink`}
          >
            {Object.entries(SORTS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-moss">
          Show
          <select
            value={filter}
            onChange={(event) =>
              setFilter(option(FILTERS, event.target.value, "all"))
            }
            className={`${selectClass} text-base text-ink`}
          >
            {Object.entries(FILTERS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p
        ref={count}
        tabIndex={-1}
        aria-live="polite"
        className="mt-6 text-sm text-moss outline-none"
      >
        {shown.length === items.length ? total : `${shown.length} of ${total}`}
      </p>

      {shown.length === 0 ? (
        <div className="mt-3 border-t border-fern/50 pt-6">
          <p>{FILTERS[filter].empty}</p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              count.current?.focus();
            }}
            className="-mx-2 mt-2 inline-flex min-h-11 items-center rounded-md px-2 font-medium text-moss underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
          >
            Show all gifts
          </button>
        </div>
      ) : (
        <ul className="mt-3 border-b border-fern/50">
          {shown.map((item) => (
            <Row key={item.id} item={item} />
          ))}
        </ul>
      )}
    </>
  );
}

function Row({ item }: { item: RegistryItem }) {
  const amount = price(item);
  const store = item.product_url ? storeName(item.product_url) : null;

  return (
    <li className="relative flex gap-4 border-t border-fern/50 py-4">
      <Thumbnail
        item={item}
        className={`size-16 shrink-0 rounded-md sm:size-20 ${item.claimed && !item.claimed_by_me ? "opacity-60" : ""}`}
      />
      <div className="grid min-w-0 flex-1 content-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <h2 className="font-serif text-xl font-medium wrap-break-word">
          {item.name}
        </h2>
        {amount && (
          <span className="tabular-nums sm:col-start-2 sm:row-start-1">
            {amount}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm empty:hidden">
          <Status item={item} />
          {store && (
            <a
              href={item.product_url}
              target="_blank"
              rel="noopener noreferrer"
              className="relative -my-3 inline-flex min-h-11 items-center text-moss underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-moss"
            >
              {store}
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

function Status({ item }: { item: RegistryItem }) {
  if (item.claimed_by_me) {
    return <span className="rounded-full bg-sage px-2.5 py-0.5">Yours</span>;
  }
  if (item.claimed) {
    return <span className="rounded-full bg-blush px-2.5 py-0.5">Claimed</span>;
  }
  return null;
}

function Thumbnail({
  item,
  className,
}: {
  item: RegistryItem;
  className: string;
}) {
  if (!item.image_url) {
    return (
      <span
        aria-hidden="true"
        className={`${className} grid place-items-center bg-mint font-serif text-3xl font-semibold text-moss`}
      >
        {[...new Intl.Segmenter().segment(item.name)][0]?.segment}
      </span>
    );
  }
  return (
    <img
      src={item.image_url}
      alt=""
      width={640}
      height={640}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`${className} bg-mint object-cover`}
    />
  );
}
