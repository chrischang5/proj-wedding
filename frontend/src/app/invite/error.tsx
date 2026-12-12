"use client";

// Catches anything unexpected on the invite pages, such as the backend being
// down while an invitation loads.
export default function InviteError({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-serif text-3xl font-medium">Something went wrong</h1>
      <p className="text-moss">We couldn&rsquo;t load your invitation.</p>
      <button
        type="button"
        onClick={retry}
        className="rounded-full bg-sage px-6 py-3 font-medium transition-colors hover:bg-fern focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
      >
        Try again
      </button>
    </main>
  );
}
