import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApiError, getRegistryItems } from "@/lib/api";
import { normalizeInviteCode } from "@/lib/invite-code";
import { InviteNav } from "../invite-nav";
import { Registry } from "./registry";

export const metadata: Metadata = {
  title: "Gift registry",
};

export default function RegistryPage({
  params,
}: PageProps<"/invite/[code]/registry">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-xl flex-col items-center gap-4">
        <InviteNav params={params} path="" label="Your RSVP" />
        <section className="w-full rounded-2xl bg-paper px-6 py-10 shadow-sm ring-1 ring-fern/40 sm:px-10">
          <h1 className="font-serif text-4xl font-medium">Gift registry</h1>
          <p className="mt-3 text-pretty text-moss">
            Claim a gift so no one else buys the same one. Other guests only see
            that it&rsquo;s taken.
          </p>
          <Suspense fallback={<RegistrySkeleton />}>
            {params.then(({ code }) => (
              <Gifts code={normalizeInviteCode(code)} />
            ))}
          </Suspense>
        </section>
      </div>
    </main>
  );
}

async function Gifts({ code }: { code: string }) {
  const items = await getRegistryItems(code).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) notFound();
    return null;
  });

  if (!items) {
    return (
      <p role="alert" className="mt-8 border-t border-fern/50 pt-6">
        We couldn&rsquo;t load the registry just now. Please refresh the page to
        try again.
      </p>
    );
  }
  return <Registry code={code} items={items} />;
}

function RegistrySkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading the gifts…
      </p>
      <ul aria-hidden="true" className="mt-8 motion-safe:animate-pulse">
        {[0, 1, 2].map((row) => (
          <li key={row} className="flex gap-4 border-t border-fern/50 py-4">
            <span className="size-16 shrink-0 rounded-md bg-mint sm:size-20" />
            <span className="flex flex-1 flex-col justify-center gap-2">
              <span className="h-5 w-1/2 rounded bg-mint" />
              <span className="h-4 w-1/4 rounded bg-mint" />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
