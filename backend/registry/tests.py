import uuid
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase

from invitation.models import Invitation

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


class RegistryItemsApiTests(TestCase):
    url = "/api/registry/items"

    @classmethod
    def setUpTestData(cls):
        cls.invitation = Invitation.objects.create(name="The Smiths")
        cls.item = RegistryItem.objects.create(
            name="Toaster", price_cad=Decimal("49.99")
        )

    def test_get_items(self):
        response = self.client.get(
            self.url,
            headers={"Authorization": f"Bearer {self.invitation.invite_code}"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            [
                {
                    "id": self.item.id,
                    "name": "Toaster",
                    "description": "",
                    "price_cad": "49.99",
                    "product_url": "",
                    "image_url": "",
                    "claimed": False,
                }
            ],
        )

    def test_get_items_shows_claimed_items_without_who_claimed_them(self):
        self.item.claimed_invitation = self.invitation
        self.item.save()

        response = self.client.get(
            self.url,
            headers={"Authorization": f"Bearer {self.invitation.invite_code}"},
        )

        [item] = response.json()
        self.assertIs(item["claimed"], True)
        self.assertNotIn("claimed_invitation", item)

    def test_get_items_without_a_valid_invite_code_returns_401(self):
        for headers in [
            {},
            {"Authorization": "Bearer ABCD2345"},
            {"Authorization": f"Bearer {uuid.uuid4()}"},
        ]:
            with self.subTest(headers=headers):
                response = self.client.get(self.url, headers=headers)

                self.assertEqual(response.status_code, 401)
