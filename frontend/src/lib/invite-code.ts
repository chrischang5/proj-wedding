export const INVITE_CODE_MAX_LENGTH = 36;

export function normalizeInviteCode(raw: string) {
  return raw
    .replace(/[\s\p{Pd}]/gu, "")
    .toLowerCase()
    .replace(
      /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/,
      "$1-$2-$3-$4-$5",
    );
}
