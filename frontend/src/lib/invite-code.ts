export const INVITE_CODE_MAX_LENGTH = 50;

export function normalizeInviteCode(raw: string) {
  return raw.replace(/[\s-]/g, "").toUpperCase();
}
