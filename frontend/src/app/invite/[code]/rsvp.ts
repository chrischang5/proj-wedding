import type { Guest, Invitation } from "@/lib/api";

// Shared by the form (instant feedback) and the Server Action (the check that
// counts), so the two can't drift apart.

export type Answer = "ATTENDING" | "DECLINED";

export const ANSWER_LABELS: Record<Answer, string> = {
  ATTENDING: "Joyfully accepts",
  DECLINED: "Regretfully declines",
};

export type RsvpForm = {
  email: string;
  // "" until the guest picks an answer.
  guests: { id: number; rsvp_status: Answer | ""; dietary_notes: string }[];
};

export type Rsvp = {
  email: string;
  guests: { id: number; rsvp_status: Answer; dietary_notes: string }[];
};

export type RsvpErrors = {
  email?: string;
  guests: Record<number, string>;
};

export const DIETARY_NOTES_MAX = 500;
export const EMAIL_INVALID = "That email doesn’t look quite right.";
const EMAIL_MAX = 254;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isAnswer(value: unknown): value is Answer {
  return value === "ATTENDING" || value === "DECLINED";
}

// The response on file, or null if anyone still needs to answer. The form
// saves everyone's answers at once, so a partial response isn't one yet.
export function savedRsvp(invitation: Invitation): Rsvp | null {
  if (invitation.guests.length === 0) return null;

  const guests: Rsvp["guests"] = [];
  for (const { id, rsvp_status, dietary_notes } of invitation.guests) {
    if (!isAnswer(rsvp_status)) return null;
    guests.push({ id, rsvp_status, dietary_notes });
  }
  return { email: invitation.email, guests };
}

// Prefilled with any earlier answers, so coming back shows what was sent.
export function formFromInvitation(invitation: Invitation): RsvpForm {
  return {
    email: invitation.email,
    guests: invitation.guests.map(({ id, rsvp_status, dietary_notes }) => ({
      id,
      rsvp_status: isAnswer(rsvp_status) ? rsvp_status : "",
      dietary_notes,
    })),
  };
}

// Checks the form against the invitation's real guests: every guest needs an
// answer. Returns the cleaned-up RSVP to save, or what to fix.
export function validateRsvp(
  form: RsvpForm,
  guests: Guest[],
): { ok: true; rsvp: Rsvp } | { ok: false; errors: RsvpErrors } {
  const errors: RsvpErrors = { guests: {} };
  const rsvp: Rsvp = { email: form.email.trim(), guests: [] };

  if (!rsvp.email) {
    errors.email = "Please add an email so we can send you updates.";
  } else if (rsvp.email.length > EMAIL_MAX || !EMAIL.test(rsvp.email)) {
    errors.email = EMAIL_INVALID;
  }

  for (const guest of guests) {
    const answer = form.guests.find((g) => g.id === guest.id);
    if (!answer || !isAnswer(answer.rsvp_status)) {
      errors.guests[guest.id] =
        `Please let us know if ${guest.first_name} can make it.`;
      continue;
    }

    const notes = answer.dietary_notes.trim();
    if (notes.length > DIETARY_NOTES_MAX) {
      errors.guests[guest.id] =
        `Please keep dietary needs under ${DIETARY_NOTES_MAX} characters.`;
      continue;
    }

    rsvp.guests.push({
      id: guest.id,
      rsvp_status: answer.rsvp_status,
      // Dietary needs only matter for guests who are coming.
      dietary_notes: answer.rsvp_status === "ATTENDING" ? notes : "",
    });
  }

  if (errors.email || Object.keys(errors.guests).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, rsvp };
}

// Server Actions can be called with anything, so check the shape before
// trusting it.
export function parseRsvpForm(input: unknown): RsvpForm | null {
  if (typeof input !== "object" || input === null) return null;
  const { email, guests } = input as Record<string, unknown>;
  if (typeof email !== "string" || !Array.isArray(guests)) return null;

  const parsed: RsvpForm["guests"] = [];
  for (const guest of guests) {
    if (typeof guest !== "object" || guest === null) return null;
    const { id, rsvp_status, dietary_notes } = guest as Record<string, unknown>;
    if (
      typeof id !== "number" ||
      typeof dietary_notes !== "string" ||
      (rsvp_status !== "" && !isAnswer(rsvp_status))
    ) {
      return null;
    }
    parsed.push({ id, rsvp_status, dietary_notes });
  }
  return { email, guests: parsed };
}
