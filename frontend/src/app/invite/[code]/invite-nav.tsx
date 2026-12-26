import Link from "next/link";
import { Suspense } from "react";
import { normalizeInviteCode } from "@/lib/invite-code";

const linkClass =
  "-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium text-moss transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss active:translate-y-px";

export function InviteNav({
  params,
  path,
  label,
}: {
  params: Promise<{ code: string }>;
  path: string;
  label: string;
}) {
  return (
    <nav
      aria-label="Invitation"
      className="flex w-full flex-wrap items-center justify-between gap-x-4"
    >
      <Link href="/" className={linkClass}>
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
      <Suspense>
        {params.then(({ code }) => (
          <Link
            href={`/invite/${encodeURIComponent(normalizeInviteCode(code))}${path}`}
            className={linkClass}
          >
            {label}
          </Link>
        ))}
      </Suspense>
    </nav>
  );
}
