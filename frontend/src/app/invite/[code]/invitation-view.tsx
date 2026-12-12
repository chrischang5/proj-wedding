"use client";

import { useState } from "react";
import type { Invitation } from "@/lib/api";
import { Card } from "./card";
import { InvitationForm } from "./invitation-form";
import { Overview } from "./overview";
import { formFromInvitation, savedRsvp, type Rsvp } from "./rsvp";

type Step = "overview" | "saved" | "form";

// The "Manage invite" flow: guests who have already responded see their
// response first; everyone else goes straight to the form. Saving shows the
// response, and editing goes back to the form.
export function InvitationView({
  code,
  invitation,
}: {
  code: string;
  invitation: Invitation;
}) {
  const [rsvp, setRsvp] = useState(() => savedRsvp(invitation));
  const [step, setStep] = useState<Step>(rsvp ? "overview" : "form");
  // False on first load, so the page doesn't grab focus before anyone acts.
  const [moved, setMoved] = useState(false);

  function goTo(next: Step) {
    setStep(next);
    setMoved(true);
  }

  if (invitation.guests.length === 0) {
    return (
      <Card title={invitation.name}>
        <p className="mt-3 text-moss">
          We couldn&rsquo;t find any guests on this invitation. Please get in
          touch with Chris &amp; Erin.
        </p>
      </Card>
    );
  }

  if (step !== "form" && rsvp) {
    return (
      <Overview
        invitation={invitation}
        rsvp={rsvp}
        justSaved={step === "saved"}
        focusTitle={moved}
        onEdit={() => goTo("form")}
      />
    );
  }

  return (
    <InvitationForm
      code={code}
      invitation={invitation}
      initial={rsvp ?? formFromInvitation(invitation)}
      focusTitle={moved}
      onSaved={(saved: Rsvp) => {
        setRsvp(saved);
        goTo("saved");
      }}
      onCancel={rsvp ? () => goTo("overview") : undefined}
    />
  );
}
