from unittest import mock

from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from django.test import TestCase

from .models import Guest, Invitation


class InvitationTests(TestCase):
    def test_invitations_get_different_codes(self):
        smith = Invitation.objects.create(name="Smith")
        jones = Invitation.objects.create(name="Jones")

        self.assertEqual(len(smith.invite_code), 8)
        self.assertNotEqual(smith.invite_code, jones.invite_code)

    def test_cannot_delete_invitation_with_guests(self):
        invitation = Invitation.objects.create(name="Smith")
        Guest.objects.create(first_name="Ann", invitation=invitation)

        with self.assertRaises(ProtectedError):
            invitation.delete()


class InvitationApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.invitation = Invitation.objects.create(
            name="The Smiths", email="smiths@example.com"
        )

    def url(self, invite_code):
        return f"/api/invitation/{invite_code}"

    def test_get_invitation(self):
        response = self.client.get(self.url(self.invitation.invite_code))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "name": "The Smiths",
                "email": "smiths@example.com",
                "guests": [],
            },
        )

    def test_get_invitation_lists_only_its_own_guests(self):
        alice = Guest.objects.create(
            first_name="Alice",
            last_name="Smith",
            dietary_notes="vegetarian",
            invitation=self.invitation,
        )
        bob = Guest.objects.create(first_name="Bob", invitation=self.invitation)
        joneses = Invitation.objects.create(name="The Joneses")
        Guest.objects.create(first_name="Carol", invitation=joneses)

        response = self.client.get(self.url(self.invitation.invite_code))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["guests"],
            [
                {
                    "id": alice.id,
                    "first_name": "Alice",
                    "last_name": "Smith",
                    "rsvp_status": "NO_ANSWER",
                    "dietary_notes": "vegetarian",
                },
                {
                    "id": bob.id,
                    "first_name": "Bob",
                    "last_name": "",
                    "rsvp_status": "NO_ANSWER",
                    "dietary_notes": "",
                },
            ],
        )

    def test_get_invitation_unknown_code_returns_404(self):
        response = self.client.get(self.url("NOTACODE"))

        self.assertEqual(response.status_code, 404)

    def test_update_invitation_changes_email(self):
        response = self.client.put(
            self.url(self.invitation.invite_code),
            {"email": "new@example.com"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["email"], "new@example.com")
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.email, "new@example.com")

    def test_update_invitation_ignores_fields_outside_schema(self):
        original_code = self.invitation.invite_code

        response = self.client.put(
            self.url(original_code),
            {"email": "new@example.com", "invite_code": "HIJACKED", "name": "X"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.invite_code, original_code)
        self.assertEqual(self.invitation.name, "The Smiths")

    def test_update_invitation_unknown_code_returns_404(self):
        response = self.client.put(
            self.url("NOTACODE"),
            {"email": "new@example.com"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 404)

    def test_update_invitation_invalid_or_blank_email_returns_422(self):
        for email in ("not-an-email", ""):
            with self.subTest(email=email):
                response = self.client.put(
                    self.url(self.invitation.invite_code),
                    {"email": email},
                    content_type="application/json",
                )

                self.assertEqual(response.status_code, 422)
                self.invitation.refresh_from_db()
                self.assertEqual(self.invitation.email, "smiths@example.com")

    def test_update_invitation_missing_or_null_email_returns_422(self):
        for payload in ({}, {"email": None}):
            with self.subTest(payload=payload):
                response = self.client.put(
                    self.url(self.invitation.invite_code),
                    payload,
                    content_type="application/json",
                )

                self.assertEqual(response.status_code, 422)
                self.invitation.refresh_from_db()
                self.assertEqual(self.invitation.email, "smiths@example.com")

    def test_update_invitation_email_longer_than_column_returns_422(self):
        response = self.client.put(
            self.url(self.invitation.invite_code),
            {"email": "a" * 250 + "@x.io"},  # 255 characters
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 422)
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.email, "smiths@example.com")

    def test_update_invitation_keeps_a_concurrent_admin_edit(self):
        def load_then_admin_edits(*args, **kwargs):
            invitation = get_object_or_404(*args, **kwargs)
            # The admin renames the invitation after the view has loaded it.
            Invitation.objects.filter(pk=invitation.pk).update(name="The Smith Family")
            return invitation

        with mock.patch(
            "guests.api.get_object_or_404", side_effect=load_then_admin_edits
        ):
            response = self.client.put(
                self.url(self.invitation.invite_code),
                {"email": "new@example.com"},
                content_type="application/json",
            )

        self.assertEqual(response.status_code, 200)
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.name, "The Smith Family")
        self.assertEqual(self.invitation.email, "new@example.com")
