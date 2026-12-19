from django.core.validators import MinValueValidator
from django.db import models

from ..guests.models import Invitation


class RegistryItem(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    claimed_invitation = models.ForeignKey(
        to=Invitation, on_delete=models.SET_NULL, related_name="invitation"
    )

    price_cad = models.DecimalField(
        max_digits=10, decimal_places=2, validators=MinValueValidator(limit_value=0)
    )

    product_url = models.URLField(blank=True)
    image_url = models.URLField(blank=True)

    def __str__(self):
        return f"{self.name} {self.description} ${self.price_cad} {self.claimed_invitation}"
