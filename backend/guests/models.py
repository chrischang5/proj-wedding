import secrets

from django.db import models

# No I, O, 0 or 1: they are easy to misread on paper.
INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_invite_code():
    return "".join(secrets.choice(INVITE_CODE_ALPHABET) for _ in range(8))


class Invitation(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(blank=True)
    invite_code = models.CharField(
        max_length=50, unique=True, default=generate_invite_code
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(invite_code__regex=rf"^[{INVITE_CODE_ALPHABET}]+$"),
                name="invitation_invite_code_valid",
                violation_error_message=(
                    f"Invite codes can only use these characters: "
                    f"{INVITE_CODE_ALPHABET}"
                ),
            )
        ]

    def __str__(self):
        return f"{self.name} {self.email}".strip()


class RSVPStatus(models.TextChoices):
    ATTENDING = "ATTENDING"
    DECLINED = "DECLINED"
    NO_ANSWER = "NO_ANSWER"


class Guest(models.Model):
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50, blank=True)
    rsvp_status = models.CharField(
        choices=RSVPStatus, max_length=15, default=RSVPStatus.NO_ANSWER
    )
    responded_at = models.DateTimeField(null=True, blank=True)
    dietary_notes = models.TextField(blank=True)

    invitation = models.ForeignKey(
        to=Invitation, on_delete=models.PROTECT, related_name="guests"
    )

    class Meta:
        ordering = ["id"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(rsvp_status__in=RSVPStatus.values),
                name="guest_rsvp_status_valid",
            )
        ]

    def __str__(self):
        return f"{self.first_name} {self.last_name}".strip()
