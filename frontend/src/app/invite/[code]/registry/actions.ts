"use server";

import { refresh } from "next/cache";
import { ApiError, claimRegistryItem, unclaimRegistryItem } from "@/lib/api";
import { normalizeInviteCode } from "@/lib/invite-code";

export type ClaimResult = "done" | "taken" | "removed" | "failed";

const OUTCOMES: Partial<Record<number, ClaimResult>> = {
  401: "failed",
  403: "taken",
  404: "removed",
  409: "taken",
};

export async function setItemClaimed(
  rawCode: string,
  itemId: number,
  claim: boolean,
): Promise<ClaimResult> {
  const code = typeof rawCode === "string" ? normalizeInviteCode(rawCode) : "";
  if (!code || !Number.isInteger(itemId) || typeof claim !== "boolean") {
    return "failed";
  }

  try {
    await (claim ? claimRegistryItem : unclaimRegistryItem)(code, itemId);
  } catch (error) {
    const result =
      error instanceof ApiError ? OUTCOMES[error.status] : undefined;
    if (!result) return "failed";
    refresh();
    return result;
  }
  refresh();
  return "done";
}
