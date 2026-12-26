import type { RegistryItem } from "@/lib/api";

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

export function Registry({ items }: { items: RegistryItem[] }) {
  if (items.length === 0) {
    return (
      <p className="mt-8 border-t border-fern/50 pt-6 text-moss">
        There&rsquo;s nothing on the registry yet. Please check back closer to
        the wedding.
      </p>
    );
  }

  return (
    <ul className="mt-8 border-b border-fern/50">
      {items.map((item) => (
        <Row key={item.id} item={item} />
      ))}
    </ul>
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
