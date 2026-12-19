from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase

from guests.models import Invitation

from .models import RegistryItem


class RegistryItemTests(TestCase):
    def test_item_needs_only_a_name_and_price(self):
        item = RegistryItem(name="Toaster", price_cad=Decimal("49.99"))

        item.full_clean()
        item.save()

        self.assertIsNone(item.claimed_invitation)
        self.assertEqual(item.product_url, "")
        self.assertEqual(item.image_url, "")

    def test_price_can_be_zero_for_no_amount_shown(self):
        item = RegistryItem(name="Toaster", price_cad=Decimal(0))

        item.full_clean()
        item.save()

    def test_price_cannot_be_negative(self):
        item = RegistryItem(name="Toaster", price_cad=Decimal("-0.01"))

        with self.assertRaises(ValidationError):
            item.full_clean()
        with self.assertRaises(IntegrityError), transaction.atomic():
            item.save()

    def test_urls_can_be_2000_characters(self):
        url = "https://example.com/" + "a" * 1980
        item = RegistryItem(
            name="Toaster",
            price_cad=Decimal("49.99"),
            product_url=url,
            image_url=url,
        )

        item.full_clean()
        item.save()

    def test_cannot_delete_invitation_that_claimed_an_item(self):
        invitation = Invitation.objects.create(name="Smith")
        RegistryItem.objects.create(
            name="Toaster",
            price_cad=Decimal("49.99"),
            claimed_invitation=invitation,
        )

        with self.assertRaises(ProtectedError):
            invitation.delete()
