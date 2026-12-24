import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeInviteCode } from "./invite-code.ts";

test("adds the dashes to a code typed without them", () => {
  assert.equal(
    normalizeInviteCode("3F2A1B4C5D6E4F708A9B0C1D2E3F4A5B"),
    "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b",
  );
});

test("doesn't split an emoji in a code that isn't a UUID", () => {
  const code = `aaaaaaa😀${"b".repeat(23)}`;

  assert.equal(normalizeInviteCode(code), code);
  assert.doesNotThrow(() => encodeURIComponent(normalizeInviteCode(code)));
});
