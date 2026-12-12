"use client";

import type { Invitation } from "@/lib/api";
import { buttonClass, Card } from "./card";
import { ANSWER_LABELS, type Answer, type Rsvp } from "./rsvp";

const ANSWER_CLASSES: Record<Answer, string> = {
  ATTENDING: "bg-sage",
  DECLINED: "bg-blush",
};

// What the invitation's response looks like now: shown right after saving,
// and to guests who come back after already responding.
export function Overview({
  invitation,
  rsvp,
  justSaved,
  focusTitle,
  onEdit,
}: {
  invitation: Invitation;
  rsvp: Rsvp;
  justSaved: boolean;
  focusTitle: boolean;
  onEdit: () => void;
}) {
  const coming = rsvp.guests.some((g) => g.rsvp_status === "ATTENDING");

  return (
    <Card
      title={justSaved ? "Thank you!" : invitation.name}
      focusTitle={focusTitle}
    >
      <p role={justSaved ? "status" : undefined} className="mt-3 text-moss">
        {justSaved
          ? `Your response is saved. ${
              coming
                ? "We can’t wait to celebrate with you."
                : "We’ll miss you, and we’re grateful you let us know."
            }`
          : "Thanks for responding. Here’s what we have for you."}
      </p>

      <ul className="mt-8 text-left">
        {invitation.guests.map((guest) => {
          const answer = rsvp.guests.find((g) => g.id === guest.id);
          if (!answer) return null;
          return (
            <li key={guest.id} className="border-t border-fern/50 py-5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span className="font-serif text-2xl font-medium">
                  {`${guest.first_name} ${guest.last_name}`.trim()}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-sm ${ANSWER_CLASSES[answer.rsvp_status]}`}
                >
                  {ANSWER_LABELS[answer.rsvp_status]}
                </span>
              </div>
              {answer.rsvp_status === "ATTENDING" && answer.dietary_notes && (
                <p className="mt-2 text-sm text-moss">
                  Dietary needs: {answer.dietary_notes}
                </p>
              )}
            </li>
          );
        })}

        <li className="border-t border-b border-fern/50 py-5">
          <span className="font-serif text-2xl font-medium">Email</span>
          <p className="mt-1 text-sm text-moss">
            {rsvp.email ? (
              <>
                We&rsquo;ll send updates to{" "}
                <span className="font-medium text-ink">{rsvp.email}</span>.
              </>
            ) : (
              "No email yet. Add one so we can send you updates."
            )}
          </p>
        </li>
      </ul>

      <button
        type="button"
        onClick={onEdit}
        className={`${buttonClass} mt-8 border border-fern hover:bg-mint`}
      >
        Edit response
      </button>
    </Card>
  );
}
