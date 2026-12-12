export const INVITE_CODE_MAX_LENGTH = 50;

// Invite codes are printed on paper, so forgive spaces, dashes and lowercase.
export function normalizeInviteCode(raw: string) {
  return raw.replace(/[\s-]/g, "").toUpperCase();
}
