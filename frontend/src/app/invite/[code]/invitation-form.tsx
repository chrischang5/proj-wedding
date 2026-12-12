"use client";

import { useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";
import type { Guest, Invitation } from "@/lib/api";
import { submitRsvp } from "./actions";
import { buttonClass, Card } from "./card";
import {
  ANSWER_LABELS,
  DIETARY_NOTES_MAX,
  validateRsvp,
  type Answer,
  type Rsvp,
  type RsvpErrors,
  type RsvpForm,
} from "./rsvp";

const CHOICES: { value: Answer; checked: string }[] = [
  {
    value: "ATTENDING",
    checked: "has-checked:border-moss has-checked:bg-sage",
  },
  {
    value: "DECLINED",
    checked: "has-checked:border-rose/50 has-checked:bg-blush",
  },
];

const NO_ERRORS: RsvpErrors = { guests: {} };

const PROBLEMS = {
  failed: "We couldn’t save your response. Please try again.",
  changed: "Your invitation has been updated. Please reload the page.",
};

const inputClass =
  "mt-2 w-full rounded-lg border border-fern bg-white px-4 py-2.5 outline-none focus:border-moss focus:ring-2 focus:ring-sage aria-invalid:border-rose";

function fullName(guest: Guest) {
  return `${guest.first_name} ${guest.last_name}`.trim();
}

// Moves focus to the first field that needs fixing, in page order.
function focusFirstError(errors: RsvpErrors, form: RsvpForm) {
  const guest = form.guests.find((g) => errors.guests[g.id]);
  const id = guest ? `rsvp-${guest.id}-ATTENDING` : errors.email && "email";
  if (id) document.getElementById(id)?.focus();
}

export function InvitationForm({
  code,
  invitation,
  initial,
  focusTitle,
  onSaved,
  onCancel,
}: {
  code: string;
  invitation: Invitation;
  initial: RsvpForm;
  focusTitle: boolean;
  onSaved: (rsvp: Rsvp) => void;
  // Only when editing a response that's already saved.
  onCancel?: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState(NO_ERRORS);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const [pending, startTransition] = useTransition();

  function setAnswer(id: number, changes: Partial<RsvpForm["guests"][number]>) {
    if (pending) return;
    setForm((current) => ({
      ...current,
      guests: current.guests.map((g) => (g.id === id ? { ...g, ...changes } : g)),
    }));
    setErrors((current) => {
      const guests = { ...current.guests };
      delete guests[id];
      return { ...current, guests };
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(null);

    const check = validateRsvp(form, invitation.guests);
    if (!check.ok) {
      flushSync(() => setErrors(check.errors));
      focusFirstError(check.errors, form);
      return;
    }

    setErrors(NO_ERRORS);
    startTransition(async () => {
      const result = await submitRsvp(code, form).catch(
        () => ({ status: "failed" }) as const,
      );
      if (result.status === "saved") {
        onSaved(result.rsvp);
      } else if (result.status === "invalid") {
        flushSync(() => setErrors(result.errors));
        focusFirstError(result.errors, form);
      } else {
        setProblem(result.status);
      }
    });
  }

  return (
    <Card title={invitation.name} focusTitle={focusTitle}>
      <p className="mt-3 text-moss">
        {onCancel
          ? "Update your response below."
          : "We would love to celebrate with you. Please let us know who can make it."}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 text-left">
        {invitation.guests.map((guest) => {
          const answer = form.guests.find((g) => g.id === guest.id);
          const error = errors.guests[guest.id];
          const errorId = `rsvp-${guest.id}-error`;
          return (
            <div key={guest.id} className="border-t border-fern/50 py-6">
              <fieldset aria-describedby={error ? errorId : undefined}>
                <legend className="font-serif text-2xl font-medium">
                  {fullName(guest)}
                </legend>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  {CHOICES.map((choice) => (
                    <label
                      key={choice.value}
                      className={`cursor-pointer rounded-full border border-fern bg-white px-3 py-2.5 text-center text-sm transition-colors hover:bg-mint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-moss ${choice.checked}`}
                    >
                      <input
                        type="radio"
                        id={`rsvp-${guest.id}-${choice.value}`}
                        name={`rsvp-${guest.id}`}
                        value={choice.value}
                        checked={answer?.rsvp_status === choice.value}
                        onChange={() =>
                          setAnswer(guest.id, { rsvp_status: choice.value })
                        }
                        className="sr-only"
                      />
                      {ANSWER_LABELS[choice.value]}
                    </label>
                  ))}
                </div>

                {error && (
                  <p id={errorId} className="mt-2 text-sm text-rose">
                    {error}
                  </p>
                )}
              </fieldset>

              {answer?.rsvp_status === "ATTENDING" && (
                <div className="mt-4">
                  <label
                    htmlFor={`dietary-${guest.id}`}
                    className="text-sm text-moss"
                  >
                    Dietary needs (optional)
                  </label>
                  <input
                    id={`dietary-${guest.id}`}
                    value={answer.dietary_notes}
                    onChange={(event) =>
                      setAnswer(guest.id, { dietary_notes: event.target.value })
                    }
                    maxLength={DIETARY_NOTES_MAX}
                    placeholder="Vegetarian, allergies…"
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          );
        })}

        <div className="border-t border-fern/50 py-6">
          <label htmlFor="email" className="font-serif text-2xl font-medium">
            Email
          </label>
          <p className="text-sm text-moss">
            We&rsquo;ll send updates and the final details here.
          </p>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => {
              if (pending) return;
              setForm({ ...form, email: event.target.value });
              setErrors({ ...errors, email: undefined });
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />
          {errors.email && (
            <p id="email-error" className="mt-2 text-sm text-rose">
              {errors.email}
            </p>
          )}
        </div>

        {problem && (
          <p role="alert" className="mb-4 text-center text-sm text-rose">
            {PROBLEMS[problem]}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass} bg-sage hover:bg-fern`}
        >
          {pending ? "Sending…" : "Send RSVP"}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className={`${buttonClass} mt-3 border border-fern hover:bg-mint`}
          >
            Cancel
          </button>
        )}
      </form>
    </Card>
  );
}
