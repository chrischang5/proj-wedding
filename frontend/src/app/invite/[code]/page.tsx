import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApiError, getInvitation } from "@/lib/api";
import { normalizeInviteCode } from "@/lib/invite-code";
import { InvitationView } from "./invitation-view";

export const metadata: Metadata = {
  title: "Your invitation",
};

export default function InvitationPage({
  params,
}: PageProps<"/invite/[code]">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-xl flex-col items-center gap-4">
        <Link
          href="/"
          className="-mx-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-md px-2 font-medium text-moss transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss active:translate-y-px"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 3 5 8l5 5" />
          </svg>
          Back to home
        </Link>
        <Suspense
          fallback={<p className="text-moss">Opening your invitation…</p>}
        >
          {params.then(({ code }) => (
            <Invitation code={normalizeInviteCode(code)} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function Invitation({ code }: { code: string }) {
  const invitation = await getInvitation(code).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  return <InvitationView code={code} invitation={invitation} />;
}
