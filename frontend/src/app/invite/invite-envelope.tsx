"use client";

import "./envelope.css";
import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { INVITE_CODE_MAX_LENGTH, normalizeInviteCode } from "@/lib/invite-code";
import { openInvitation, type OpenInvitationError } from "./actions";

const MESSAGES: Record<OpenInvitationError | "empty", string> = {
  empty: "Please enter your invite code.",
  incorrect: "That code doesn’t match an invitation. Please try again.",
  unavailable: "We couldn’t check your code just now. Please try again.",
};

// A folded letter rises out of the envelope and opens up to the invite code
// box. The animation itself is CSS: see envelope.css.
export function InviteEnvelope() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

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

    startTransition(async () => {
      // A correct code redirects (Next.js handles that); otherwise we get
      // back why the code can't be used.
      const { error } = await openInvitation(code).catch((thrown: unknown) => {
        unstable_rethrow(thrown);
        return { error: "unavailable" } as const;
      });
      reprompt(MESSAGES[error]);
    });
  }

  return (
    <div className="envelope">
      <div className="envelope-lining" />

      <div
        className={`letter-group${shaking ? " is-shaking" : ""}`}
        onAnimationEnd={(event) => {
          if (event.animationName === "letter-shake") setShaking(false);
          if (event.animationName === "letter-form-in") {
            input.current?.focus({ preventScroll: true });
          }
        }}
      >
        <div className="letter">
          <div className="letter-paper letter-top flex flex-col items-center justify-center px-6 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-moss">
              Chris &amp; Erin
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium">
              You&rsquo;re invited
            </h1>
            <p className="mt-3 text-sm text-moss">
              We&rsquo;d love for you to celebrate with us.
            </p>
          </div>

          <div className="letter-cover" aria-hidden="true">
            <div className="letter-cover-front letter-paper">
              <span className="grid size-16 place-items-center rounded-full border border-fern font-serif text-2xl font-semibold text-moss">
                C&amp;E
              </span>
              <span className="text-xs font-medium uppercase tracking-[0.25em] text-moss">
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
            maxLength={INVITE_CODE_MAX_LENGTH}
            className="mt-2 w-full rounded-lg border border-fern bg-white px-4 py-3 text-center font-mono text-xl uppercase tracking-[0.3em] outline-none focus:border-moss focus:ring-2 focus:ring-sage aria-invalid:border-rose"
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

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-sage px-6 py-3 font-medium transition-colors hover:bg-fern focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss disabled:opacity-60"
          >
            {pending ? "Opening…" : "Open invitation"}
          </button>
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
