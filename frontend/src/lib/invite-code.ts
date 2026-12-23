export const INVITE_CODE_MAX_LENGTH = 36;

export function normalizeInviteCode(raw: string) {
  return raw
    .replace(/[\s\p{Pd}]/gu, "")
    .toLowerCase()
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
