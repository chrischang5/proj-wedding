"use server";

import {
  ApiError,
  getInvitation,
  updateGuest,
  updateInvitation,
} from "@/lib/api";
import { normalizeInviteCode } from "@/lib/invite-code";
import {
  EMAIL_INVALID,
  parseRsvpForm,
  validateRsvp,
  type Rsvp,
  type RsvpErrors,
} from "./rsvp";

export type SubmitRsvpResult =
  | { status: "saved"; rsvp: Rsvp }
  | { status: "invalid"; errors: RsvpErrors }
  | { status: "changed" }
  | { status: "failed" };

export async function submitRsvp(
  rawCode: string,
  input: unknown,
): Promise<SubmitRsvpResult> {
  const code = typeof rawCode === "string" ? normalizeInviteCode(rawCode) : "";
  const form = parseRsvpForm(input);
  if (!code || !form) {
    return { status: "failed" };
  }

  try {
    // Validate against the invitation's real guests, not the list the
    // browser sent. The invite code is what authorizes the change: the
    // backend only finds guests that belong to this invitation.
    const invitation = await getInvitation(code);
    if (invitation.guests.some(({ id }) => !form.guests.some((g) => g.id === id))) {
      return { status: "changed" };
    }
    const result = validateRsvp(form, invitation.guests);
    if (!result.ok) {
      return { status: "invalid", errors: result.errors };
    }

    // PUT is idempotent, so if one of these fails, sending the form again
    // is safe.
    const { email, guests } = result.rsvp;
    const [emailAccepted] = await Promise.all([
      updateInvitation(code, { email }).then(
        () => true,
        (error: unknown) => {
          // The backend checks emails more strictly than the form does
          // (Django's validator), so its 422 is a field error, not a failure.
          if (error instanceof ApiError && error.status === 422) return false;
          throw error;
        },
      ),
      ...guests.map(({ id, rsvp_status, dietary_notes }) =>
        updateGuest(code, id, { rsvp_status, dietary_notes }),
      ),
    ]);

    if (!emailAccepted) {
      return { status: "invalid", errors: { email: EMAIL_INVALID, guests: {} } };
    }
    return { status: "saved", rsvp: result.rsvp };
  } catch {
    return { status: "failed" };
  }
}
