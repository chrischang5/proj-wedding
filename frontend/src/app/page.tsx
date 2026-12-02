import { Suspense } from "react";
import { connection } from "next/server";
import { getHealth } from "@/lib/api";

async function BackendStatus() {
  // Check on every request, never at build time.
  await connection();

  const status = await getHealth().then(
    (health) => health.status,
    () => "unreachable",
  );

  return <p>Backend: {status}</p>;
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-semibold">proj-wedding</h1>
      <Suspense fallback={<p>Backend: checking...</p>}>
        <BackendStatus />
      </Suspense>
    </main>
  );
}
