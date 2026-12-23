export const INVITE_CODE_MAX_LENGTH = 36;

export function normalizeInviteCode(raw: string) {
  return raw.replace(/\s/g, "").toLowerCase();
}
