import type { Metadata } from "next";
import { InviteEnvelope } from "./invite-envelope";

export const metadata: Metadata = {
  title: "Open your invitation",
};

export default function InvitePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <InviteEnvelope />
    </main>
  );
}
