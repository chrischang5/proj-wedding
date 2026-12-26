"use client";

import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type TransitionStartFunction,
} from "react";
import type { RegistryItem } from "@/lib/api";
import { setItemClaimed, type ClaimResult } from "./actions";
import { buttonClass } from "../card";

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

const CLAIM_ERRORS: Record<Exclude<ClaimResult, "done">, string> = {
  taken: "Sorry, someone else has just claimed this gift.",
  removed: "Sorry, this gift has just been taken off the registry.",
  failed: "We couldn’t save that just now. Please try again.",
};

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

function onBackdrop(event: {
  target: EventTarget;
  currentTarget: Element;
  clientX: number;
  clientY: number;
}) {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    event.target === event.currentTarget &&
    (event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom)
  );
}

const selectClass =
  "mt-1 w-full rounded-lg border border-moss/60 bg-paper px-3 py-2.5 transition-colors hover:bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss";

export function Registry({
  code,
  items,
}: {
  code: string;
  items: RegistryItem[];
}) {
  const searchParams = useSearchParams();
  const [sort, setSort] = useState(() =>
    option(SORTS, searchParams.get("sort"), "name"),
  );
  const [filter, setFilter] = useState(() =>
    option(FILTERS, searchParams.get("show"), "all"),
  );
  const count = useRef<HTMLParagraphElement>(null);
  const [opened, setOpened] = useState<RegistryItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const pressedBackdrop = useRef(false);
  const [saving, startSaving] = useTransition();
  const listed = opened && items.find((item) => item.id === opened.id);
  const open = listed ?? opened;

  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [open, saving]);

  useEffect(() => {
    const ignoreRepeat = (event: MouseEvent) => {
      if (event.detail > 1) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const ignoreHeldEnter = (event: KeyboardEvent) => {
      if (event.repeat && event.key === "Enter") event.preventDefault();
    };
    document.addEventListener("click", ignoreRepeat, true);
    document.addEventListener("keydown", ignoreHeldEnter, true);
    return () => {
      document.removeEventListener("click", ignoreRepeat, true);
      document.removeEventListener("keydown", ignoreHeldEnter, true);
    };
  }, []);

  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  useEffect(() => {
    const url = new URL(location.href);
    if (sort === "name") url.searchParams.delete("sort");
    else url.searchParams.set("sort", sort);
    if (filter === "all") url.searchParams.delete("show");
    else url.searchParams.set("show", filter);
    if (url.href !== location.href) history.replaceState(null, "", url);
  }, [sort, filter]);

  const shown = items.filter(FILTERS[filter].test).sort(SORTS[sort].compare);
  const total = `${items.length} ${items.length === 1 ? "gift" : "gifts"}`;

  return (
    <>
      {items.length === 0 ? (
        <p
          ref={count}
          tabIndex={-1}
          className="mt-8 border-t border-fern/50 pt-6 text-moss outline-none"
        >
          There&rsquo;s nothing on the registry yet. Please check back closer to
          the wedding.
        </p>
      ) : (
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
            {shown.length === items.length
              ? total
              : `${shown.length} of ${total}`}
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
                <Row
                  key={item.id}
                  item={item}
                  onOpen={(button) => {
                    if (saving) return;
                    opener.current = button;
                    setOpened(item);
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="registry-item-name"
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
        onClose={(event) => {
          if (saving) return;
          setOpened(null);
          const focused = document.activeElement;
          if (
            focused === document.body ||
            event.currentTarget.contains(focused)
          ) {
            const target = opener.current?.isConnected
              ? opener.current
              : count.current;
            target?.focus();
          }
        }}
        onPointerDown={(event) => {
          pressedBackdrop.current = onBackdrop(event);
        }}
        onClick={(event) => {
          if (!saving && pressedBackdrop.current && onBackdrop(event)) {
            event.currentTarget.close();
          }
        }}
        className="fixed inset-0 m-auto h-fit max-h-[min(90dvh,48rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-paper p-0 text-ink shadow-lg backdrop:bg-ink/60"
      >
        {open && (
          <ItemDetails
            key={open.id}
            code={code}
            item={open}
            removed={!listed}
            saving={saving}
            startSaving={startSaving}
            onClose={() => dialog.current?.close()}
          />
        )}
      </dialog>
    </>
  );
}

function Row({
  item,
  onOpen,
}: {
  item: RegistryItem;
  onOpen: (button: HTMLButtonElement) => void;
}) {
  const amount = price(item);
  const store = item.product_url ? storeName(item.product_url) : null;

  return (
    <li className="group relative flex gap-4 border-t border-fern/50 py-4">
      <Thumbnail
        item={item}
        className={`size-16 shrink-0 rounded-md sm:size-20 ${item.claimed && !item.claimed_by_me ? "opacity-60" : ""}`}
      />
      <div className="grid min-w-0 flex-1 content-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <h2 className="font-serif text-xl font-medium wrap-break-word">
          <button
            type="button"
            onClick={(event) => onOpen(event.currentTarget)}
            className="text-left underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-moss"
          >
            {item.name}
          </button>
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
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!item.image_url || failedUrl === item.image_url) {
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
      ref={(image) => {
        if (image?.complete) {
          image.decode().catch(() => setFailedUrl(item.image_url));
        }
      }}
      onError={() => setFailedUrl(item.image_url)}
      className={`${className} bg-mint object-cover`}
    />
  );
}

function claimStatus(item: RegistryItem, removed: boolean) {
  if (removed) return "This gift is no longer on the registry.";
  if (item.claimed_by_me) return "You’re giving this gift.";
  if (item.claimed) return "Another guest is giving this gift.";
  return "No one has claimed this gift yet.";
}

function ItemDetails({
  code,
  item,
  removed,
  saving,
  startSaving,
  onClose,
}: {
  code: string;
  item: RegistryItem;
  removed: boolean;
  saving: boolean;
  startSaving: TransitionStartFunction;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const amount = price(item);
  const store = item.product_url ? storeName(item.product_url) : null;

  function setClaimed(claim: boolean) {
    if (saving) return;
    setError(null);
    startSaving(async () => {
      const result = await setItemClaimed(code, item.id, claim).catch(
        () => "failed" as const,
      );
      if (result === "done") return;
      setError(CLAIM_ERRORS[result]);
      if (result !== "failed") status.current?.focus();
    });
  }

  return (
    <div className="relative p-6 sm:p-8">
      <button
        type="button"
        aria-disabled={saving}
        onClick={() => {
          if (!saving) onClose();
        }}
        aria-label="Close"
        className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-paper text-moss shadow-sm transition-colors hover:bg-mint hover:text-ink aria-disabled:cursor-progress aria-disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d="m3.5 3.5 9 9m0-9-9 9" />
        </svg>
      </button>

      {item.image_url && (
        <Thumbnail
          item={item}
          className="mb-6 aspect-[16/10] h-auto w-full rounded-lg"
        />
      )}

      <div
        className={`flex items-baseline justify-between gap-x-4 ${item.image_url ? "" : "pt-2 pr-12"}`}
      >
        <h2
          id="registry-item-name"
          className="min-w-0 font-serif text-3xl font-medium wrap-break-word"
        >
          {item.name}
        </h2>
        {amount && (
          <span className="shrink-0 text-lg tabular-nums">{amount}</span>
        )}
      </div>

      {item.description && (
        <p className="mt-3 text-pretty whitespace-pre-line text-moss">
          {item.description}
        </p>
      )}

      {store && (
        <a
          href={item.product_url}
          target="_blank"
          rel="noopener noreferrer"
          className="-mx-2 mt-2 inline-flex min-h-11 items-center rounded-md px-2 font-medium text-moss underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
        >
          See it at {store}
        </a>
      )}

      <p
        ref={status}
        role="status"
        tabIndex={-1}
        className="mt-6 border-t border-fern/50 pt-6 font-medium outline-none"
      >
        {claimStatus(item, removed)}
      </p>

      <p aria-live="assertive" className="mt-1 min-h-6 text-sm text-rose">
        {error}
      </p>

      {!removed &&
        (item.claimed_by_me ? (
          <button
            type="button"
            aria-disabled={saving}
            onClick={() => setClaimed(false)}
            className={`${buttonClass} mt-2 border border-fern hover:bg-mint active:translate-y-px aria-disabled:cursor-progress aria-disabled:opacity-60`}
          >
            {saving ? "Unclaiming…" : "Unclaim gift"}
          </button>
        ) : (
          !item.claimed && (
            <button
              type="button"
              aria-disabled={saving}
              onClick={() => setClaimed(true)}
              className={`${buttonClass} mt-2 bg-sage hover:bg-fern active:translate-y-px aria-disabled:cursor-progress aria-disabled:opacity-60`}
            >
              {saving ? "Claiming…" : "Claim this gift"}
            </button>
          )
        ))}
    </div>
  );
}
