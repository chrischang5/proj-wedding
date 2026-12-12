import type { Metadata } from "next";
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
      {/* The code is only known per request, so the invitation streams in. */}
      <Suspense
        fallback={<p className="text-moss">Opening your invitation…</p>}
      >
        {params.then(({ code }) => (
          <Invitation code={normalizeInviteCode(code)} />
        ))}
      </Suspense>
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
