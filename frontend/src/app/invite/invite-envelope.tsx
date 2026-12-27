"use client";

import "./envelope.css";
import { unstable_rethrow } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { normalizeInviteCode } from "@/lib/invite-code";
import {
  openInvitation,
  openRegistry,
  type OpenInvitationError,
} from "./actions";

const MESSAGES: Record<OpenInvitationError | "empty", string> = {
  empty: "Please enter your invite code.",
  incorrect: "That code doesn’t match an invitation. Please try again.",
  unavailable: "We couldn’t check your code just now. Please try again.",
};

export function InviteEnvelope() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [pending, startTransition] = useTransition();
  const [opening, setOpening] = useState<"rsvp" | "registry">("rsvp");
  const [open, setOpen] = useState(false);
  const envelope = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setOpen(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -50% 0px" },
    );
    if (envelope.current) observer.observe(envelope.current);
    return () => observer.disconnect();
  }, []);

  function reprompt(message: string) {
    setError(message);
    setAttempt((n) => n + 1);
    setShaking(true);
    input.current?.focus();
    input.current?.select();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!normalizeInviteCode(code)) {
      reprompt(MESSAGES.empty);
      return;
    }

    const { submitter } = event.nativeEvent as SubmitEvent;
    const page =
      submitter instanceof HTMLButtonElement && submitter.value === "registry"
        ? "registry"
        : "rsvp";
    setOpening(page);
    startTransition(async () => {
      const openPage = page === "registry" ? openRegistry : openInvitation;
      const { error } = await openPage(code).catch((thrown: unknown) => {
        unstable_rethrow(thrown);
        return { error: "unavailable" } as const;
      });
      reprompt(MESSAGES[error]);
    });
  }

  return (
    <div
      ref={envelope}
      className={`envelope${open ? " is-open" : ""}`}
      onFocus={() => setOpen(true)}
    >
      <div className="envelope-lining" />

      <div
        className={`letter-group${shaking ? " is-shaking" : ""}`}
        onAnimationEnd={(event) => {
          if (event.animationName === "letter-shake") setShaking(false);
          if (event.animationName === "letter-form-in") {
            const group = event.currentTarget;
            const { top, bottom } = group.getBoundingClientRect();
            if (
              top < innerHeight &&
              bottom > 0 &&
              !group.contains(document.activeElement)
            ) {
              input.current?.focus({ preventScroll: true });
            }
          }
        }}
      >
        <div className="letter">
          <div className="letter-paper letter-top flex flex-col items-center justify-center px-6 text-center">
            <h2 className="font-serif text-4xl font-medium">
              You&rsquo;re invited
            </h2>
            <p className="mt-3 text-sm text-pretty text-moss">
              Chris &amp; Erin would love to celebrate with you.
            </p>
          </div>

          <div className="letter-cover" aria-hidden="true">
            <div className="letter-cover-front letter-paper">
              <span className="grid size-16 place-items-center rounded-full border border-fern font-serif text-2xl font-semibold text-moss">
                C&amp;E
              </span>
              <span className="text-sm text-moss">
                Chris &amp; Erin
              </span>
            </div>
            <div className="letter-cover-back letter-paper letter-bottom" />
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          className="letter-form letter-paper letter-bottom flex flex-col items-center px-6 pt-6 text-center"
        >
          <label htmlFor="invite-code" className="text-sm text-moss">
            Enter your personal invite code
          </label>
          <input
            ref={input}
            id="invite-code"
            name="code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-invalid={error !== null}
            aria-describedby={error ? "invite-code-error" : undefined}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="mt-2 w-full rounded-lg border border-fern bg-white px-4 py-3 text-center font-mono text-xl uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss aria-invalid:border-rose"
          />
          <p
            id="invite-code-error"
            aria-live="polite"
            className="mt-2 min-h-10 text-sm text-rose"
          >
            <span key={attempt} className="letter-error">
              {error}
            </span>
          </p>

          <div className="flex w-full gap-3">
            <button
              type="submit"
              disabled={pending}
              className="flex-1 rounded-full bg-sage px-4 py-3 font-medium transition-colors hover:bg-fern focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss active:translate-y-px disabled:opacity-60"
            >
              {pending && opening === "rsvp" ? "Opening…" : "RSVP"}
            </button>
            <button
              type="submit"
              value="registry"
              disabled={pending}
              className="flex-1 rounded-full border border-fern px-4 py-3 font-medium transition-colors hover:bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss active:translate-y-px disabled:opacity-60"
            >
              {pending && opening === "registry" ? "Opening…" : "Gift registry"}
            </button>
          </div>
        </form>
      </div>

      <div className="envelope-pocket" />
      <div className="envelope-flap" />
      <div className="envelope-seal" aria-hidden="true">
        C&amp;E
      </div>
    </div>
  );
}
