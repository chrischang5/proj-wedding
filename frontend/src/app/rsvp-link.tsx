"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function RsvpLink({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      href="#rsvp"
      scroll={false}
      onClick={() => document.getElementById("rsvp")?.scrollIntoView()}
      className={className}
    >
      {children}
    </Link>
  );
}
