from django.db import models
from django.db.models.functions import Lower

from invitation.models import Invitation


class RegistryItem(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    price_cad = models.DecimalField(max_digits=10, decimal_places=2)

    product_url = models.URLField(
        blank=True,
        max_length=2000,
    )
    image_url = models.URLField(blank=True, max_length=2000)

    claimed_invitation = models.ForeignKey(
        null=True,
        blank=True,
        to=Invitation,
        on_delete=models.PROTECT,
        related_name="claimed_items",
    )

    class Meta:
        ordering = [Lower("name"), "id"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(price_cad__gte=0),
                name="registryitem_price_cad_non_negative",
                violation_error_message="Prices can only be non-negative",
            )
        ]

    def __str__(self):
        return self.name
