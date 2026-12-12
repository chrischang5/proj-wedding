"use server";

import { redirect } from "next/navigation";
import { ApiError, getInvitation } from "@/lib/api";
import { INVITE_CODE_MAX_LENGTH, normalizeInviteCode } from "@/lib/invite-code";

export type OpenInvitationError = "incorrect" | "unavailable";

// Checks the code against the backend. A correct code redirects to the
// invitation, so this only returns when the code can't be used.
export async function openInvitation(
  rawCode: string,
): Promise<{ error: OpenInvitationError }> {
  // Anyone can call a Server Action, so don't trust the argument's type.
  const code = typeof rawCode === "string" ? normalizeInviteCode(rawCode) : "";
  if (!code || code.length > INVITE_CODE_MAX_LENGTH) {
    return { error: "incorrect" };
  }

  try {
    await getInvitation(code);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { error: "incorrect" };
    }
    return { error: "unavailable" };
  }

  // Outside the try: redirect() works by throwing.
  redirect(`/invite/${encodeURIComponent(code)}`);
}
