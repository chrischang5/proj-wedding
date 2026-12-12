"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const buttonClass =
  "w-full rounded-full px-6 py-3 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss disabled:opacity-60";

// The paper card each step of the invitation sits on.
export function Card({
  title,
  focusTitle = false,
  children,
}: {
  title: string;
  // Switching steps removes the button that was just clicked, so focus moves
  // to the new step's title instead of getting lost. Not on first load.
  focusTitle?: boolean;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusTitle) heading.current?.focus();
  }, [focusTitle]);

  return (
    <section className="w-full max-w-xl rounded-2xl bg-paper px-6 py-10 text-center shadow-sm ring-1 ring-fern/40 sm:px-10">
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-moss">
        Chris &amp; Erin
      </p>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-2 font-serif text-4xl font-medium outline-none"
      >
        {title}
      </h1>
      {children}
    </section>
  );
}
