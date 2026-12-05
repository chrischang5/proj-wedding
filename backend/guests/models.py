from django.db import models


# Create your models here.
class Guest(models.Model):
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50, blank=True)
    RSVPStatus = models.TextChoices("RSVPStatus", "ATTENDING DECLINED NO_ANSWER")
    rsvp_status = models.CharField(
        choices=RSVPStatus, max_length=15, default=RSVPStatus.NO_ANSWER
    )
    responded_at = models.DateTimeField(null=True, blank=True)
    dietary_notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name}".strip()
