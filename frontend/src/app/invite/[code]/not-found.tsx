import Link from "next/link";

// Someone opened /invite/<code> directly with a code that doesn't exist.
export default function InvitationNotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-serif text-3xl font-medium">
        We couldn&rsquo;t find that invitation
      </h1>
      <p className="text-moss">
        Please check the code on your invitation and try again.
      </p>
      <Link
        href="/invite"
        className="rounded-full bg-sage px-6 py-3 font-medium transition-colors hover:bg-fern focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
      >
        Enter your code
      </Link>
    </main>
  );
}
