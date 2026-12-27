import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApiError, getInvitation } from "@/lib/api";
import { normalizeInviteCode } from "@/lib/invite-code";
import { InvitationView } from "./invitation-view";
import { InviteNav } from "./invite-nav";

export const metadata: Metadata = {
  title: "Your invitation",
};

export default function InvitationPage({
  params,
}: PageProps<"/invite/[code]">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-xl flex-col items-center gap-4">
        <InviteNav params={params} path="/registry" label="Gift registry" />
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
