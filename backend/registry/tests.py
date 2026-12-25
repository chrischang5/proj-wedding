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
                    "claimed_by_me": False,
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
        self.assertIs(item["claimed_by_me"], True)
        self.assertNotIn("claimed_invitation", item)

    def test_get_items_shows_an_item_someone_else_claimed_as_not_mine(self):
        self.item.claimed_invitation = Invitation.objects.create(name="The Joneses")
        self.item.save()

        response = self.client.get(
            self.url,
            headers={"Authorization": f"Bearer {self.invitation.invite_code}"},
        )

        [item] = response.json()
        self.assertIs(item["claimed"], True)
        self.assertIs(item["claimed_by_me"], False)

    def test_get_items_sorts_by_name_ignoring_case_then_by_id(self):
        apron = RegistryItem.objects.create(name="apron", price_cad=Decimal("20.00"))
        oven = RegistryItem.objects.create(
            name="Dutch oven", price_cad=Decimal("90.00")
        )
        blender = RegistryItem.objects.create(
            name="Blender", price_cad=Decimal("60.00")
        )
        second_toaster = RegistryItem.objects.create(
            name="Toaster", price_cad=Decimal("39.99")
        )

        response = self.client.get(
            self.url,
            headers={"Authorization": f"Bearer {self.invitation.invite_code}"},
        )

        self.assertEqual(
            [item["id"] for item in response.json()],
            [apron.id, blender.id, oven.id, self.item.id, second_toaster.id],
        )

    def test_get_items_without_a_valid_invite_code_returns_401(self):
        for headers in [
            {},
            {"Authorization": "Bearer ABCD2345"},
            {"Authorization": f"Bearer {uuid.uuid4()}"},
        ]:
            with self.subTest(headers=headers):
                response = self.client.get(self.url, headers=headers)

                self.assertEqual(response.status_code, 401)


class ClaimItemApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.invitation = Invitation.objects.create(name="The Smiths")
        cls.other_invitation = Invitation.objects.create(name="The Joneses")
        cls.item = RegistryItem.objects.create(
            name="Toaster", price_cad=Decimal("49.99")
        )

    def claim(self, item_id, invitation):
        return self.client.put(
            f"/api/registry/items/{item_id}/claim",
            headers={"Authorization": f"Bearer {invitation.invite_code}"},
        )

    def test_claim_an_unclaimed_item(self):
        response = self.claim(self.item.id, self.invitation)

        self.assertEqual(response.status_code, 204)
        self.item.refresh_from_db()
        self.assertEqual(self.item.claimed_invitation, self.invitation)

    def test_claiming_your_own_item_again_succeeds(self):
        self.claim(self.item.id, self.invitation)

        response = self.claim(self.item.id, self.invitation)

        self.assertEqual(response.status_code, 204)
        self.item.refresh_from_db()
        self.assertEqual(self.item.claimed_invitation, self.invitation)

    def test_claiming_an_item_someone_else_claimed_returns_409(self):
        self.claim(self.item.id, self.other_invitation)

        response = self.claim(self.item.id, self.invitation)

        self.assertEqual(response.status_code, 409)
        self.assertEqual(
            response.json(), {"message": "This item has already been claimed"}
        )
        self.item.refresh_from_db()
        self.assertEqual(self.item.claimed_invitation, self.other_invitation)

    def test_claiming_an_item_that_does_not_exist_returns_404(self):
        for item_id in [self.item.id + 1, "abc"]:
            with self.subTest(item_id=item_id):
                response = self.claim(item_id, self.invitation)

                self.assertEqual(response.status_code, 404)

    def test_claim_without_a_valid_invite_code_returns_401(self):
        for headers in [
            {},
            {"Authorization": "Bearer ABCD2345"},
            {"Authorization": f"Bearer {uuid.uuid4()}"},
        ]:
            with self.subTest(headers=headers):
                response = self.client.put(
                    f"/api/registry/items/{self.item.id}/claim", headers=headers
                )

                self.assertEqual(response.status_code, 401)
                self.item.refresh_from_db()
                self.assertIsNone(self.item.claimed_invitation)


class UnclaimItemApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.invitation = Invitation.objects.create(name="The Smiths")
        cls.other_invitation = Invitation.objects.create(name="The Joneses")
        cls.item = RegistryItem.objects.create(
            name="Toaster",
            price_cad=Decimal("49.99"),
            claimed_invitation=cls.invitation,
        )

    def unclaim(self, item_id, invitation):
        return self.client.delete(
            f"/api/registry/items/{item_id}/claim",
            headers={"Authorization": f"Bearer {invitation.invite_code}"},
        )

    def test_unclaim_your_own_item(self):
        response = self.unclaim(self.item.id, self.invitation)

        self.assertEqual(response.status_code, 204)
        self.item.refresh_from_db()
        self.assertIsNone(self.item.claimed_invitation)

    def test_unclaiming_one_item_leaves_your_other_items_claimed(self):
        other_item = RegistryItem.objects.create(
            name="Kettle",
            price_cad=Decimal("29.99"),
            claimed_invitation=self.invitation,
        )

        response = self.unclaim(self.item.id, self.invitation)

        self.assertEqual(response.status_code, 204)
        self.item.refresh_from_db()
        self.assertIsNone(self.item.claimed_invitation)
        other_item.refresh_from_db()
        self.assertEqual(other_item.claimed_invitation, self.invitation)

    def test_unclaiming_an_item_nobody_claimed_succeeds(self):
        unclaimed_item = RegistryItem.objects.create(
            name="Kettle", price_cad=Decimal("29.99")
        )

        response = self.unclaim(unclaimed_item.id, self.invitation)

        self.assertEqual(response.status_code, 204)
        unclaimed_item.refresh_from_db()
        self.assertIsNone(unclaimed_item.claimed_invitation)

    def test_unclaiming_an_item_someone_else_claimed_returns_403(self):
        response = self.unclaim(self.item.id, self.other_invitation)

        self.assertEqual(response.status_code, 403)
        self.assertEqual(
            response.json(), {"message": "This item was claimed by someone else"}
        )
        self.item.refresh_from_db()
        self.assertEqual(self.item.claimed_invitation, self.invitation)

    def test_unclaiming_an_item_that_does_not_exist_returns_404(self):
        for item_id in [self.item.id + 1, "abc"]:
            with self.subTest(item_id=item_id):
                response = self.unclaim(item_id, self.invitation)

                self.assertEqual(response.status_code, 404)

    def test_unclaim_without_a_valid_invite_code_returns_401(self):
        for headers in [
            {},
            {"Authorization": "Bearer ABCD2345"},
            {"Authorization": f"Bearer {uuid.uuid4()}"},
        ]:
            with self.subTest(headers=headers):
                response = self.client.delete(
                    f"/api/registry/items/{self.item.id}/claim", headers=headers
                )

                self.assertEqual(response.status_code, 401)
                self.item.refresh_from_db()
                self.assertEqual(self.item.claimed_invitation, self.invitation)
