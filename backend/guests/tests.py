from datetime import timedelta
from unittest import mock

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from django.test import TestCase
from django.utils import timezone

from .models import Guest, Invitation, RSVPStatus


class InvitationTests(TestCase):
    def test_invitations_get_different_codes(self):
        smith = Invitation.objects.create(name="Smith")
        jones = Invitation.objects.create(name="Jones")

        self.assertEqual(len(smith.invite_code), 8)
        self.assertNotEqual(smith.invite_code, jones.invite_code)

    def test_invite_code_must_use_the_alphabet(self):
        for code in ["", "abcd2345", "SMITH-27", "ABCD0123"]:
            with self.subTest(code=code):
                invitation = Invitation(name="Smith", invite_code=code)
                with self.assertRaises(ValidationError):
                    invitation.full_clean()
                with self.assertRaises(IntegrityError), transaction.atomic():
                    invitation.save()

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


class GuestApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.smiths = Invitation.objects.create(name="The Smiths")
        cls.jones = Invitation.objects.create(name="The Joneses")
        cls.alice = Guest.objects.create(first_name="Alice", invitation=cls.smiths)
        cls.bob = Guest.objects.create(first_name="Bob", invitation=cls.jones)

    def url(self, invite_code, guest_id):
        return f"/api/invitation/{invite_code}/guest/{guest_id}"

    def put(self, invite_code, guest_id, payload):
        return self.client.put(
            self.url(invite_code, guest_id),
            payload,
            content_type="application/json",
        )

    def test_update_guest_rsvp(self):
        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "ATTENDING", "dietary_notes": "vegetarian"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["rsvp_status"], "ATTENDING")
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.rsvp_status, RSVPStatus.ATTENDING)
        self.assertEqual(self.alice.dietary_notes, "vegetarian")

    def test_update_guest_records_when_they_responded(self):
        before = timezone.now()
        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "ATTENDING", "dietary_notes": ""},
        )
        after = timezone.now()

        self.assertEqual(response.status_code, 200)
        self.alice.refresh_from_db()
        self.assertLessEqual(before, self.alice.responded_at)
        self.assertLessEqual(self.alice.responded_at, after)

    def test_update_guest_again_moves_responded_at_forward(self):
        earlier = timezone.now() - timedelta(days=30)
        self.alice.rsvp_status = RSVPStatus.ATTENDING
        self.alice.responded_at = earlier
        self.alice.save()

        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "DECLINED", "dietary_notes": ""},
        )

        self.assertEqual(response.status_code, 200)
        self.alice.refresh_from_db()
        self.assertGreater(self.alice.responded_at, earlier)

    def test_update_guest_no_answer_returns_422(self):
        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "NO_ANSWER", "dietary_notes": ""},
        )

        self.assertEqual(response.status_code, 422)
        self.alice.refresh_from_db()
        self.assertIsNone(self.alice.responded_at)

    def test_update_guest_from_another_invitation_returns_404(self):
        # Smiths' code, Bob's id: Bob belongs to the Joneses.
        response = self.put(
            self.smiths.invite_code,
            self.bob.id,
            {"rsvp_status": "DECLINED", "dietary_notes": ""},
        )

        self.assertEqual(response.status_code, 404)
        self.bob.refresh_from_db()
        self.assertEqual(self.bob.rsvp_status, RSVPStatus.NO_ANSWER)

    def test_update_guest_cross_invitation_matches_nonexistent_guest(self):
        # A wrong invitation must look the same as a guest that does not
        # exist, so a caller cannot use the API to discover guest ids.
        payload = {"rsvp_status": "DECLINED", "dietary_notes": ""}

        wrong_invitation = self.put(self.smiths.invite_code, self.bob.id, payload)
        no_such_guest = self.put(self.smiths.invite_code, 999999, payload)

        self.assertEqual(wrong_invitation.status_code, no_such_guest.status_code)
        self.assertEqual(wrong_invitation.json(), no_such_guest.json())

    def test_update_guest_unknown_code_returns_404(self):
        response = self.put(
            "NOTACODE",
            self.alice.id,
            {"rsvp_status": "ATTENDING", "dietary_notes": ""},
        )

        self.assertEqual(response.status_code, 404)

    def test_update_guest_invalid_rsvp_status_returns_422(self):
        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "MAYBE", "dietary_notes": ""},
        )

        self.assertEqual(response.status_code, 422)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.rsvp_status, RSVPStatus.NO_ANSWER)

    def test_update_guest_blank_dietary_notes_clears_them(self):
        self.alice.dietary_notes = "vegetarian"
        self.alice.save()

        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "ATTENDING", "dietary_notes": ""},
        )

        self.assertEqual(response.status_code, 200)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.dietary_notes, "")

    def test_update_guest_missing_or_null_dietary_notes_returns_422(self):
        payloads = (
            {"rsvp_status": "ATTENDING"},
            {"rsvp_status": "ATTENDING", "dietary_notes": None},
        )
        for payload in payloads:
            with self.subTest(payload=payload):
                response = self.put(self.smiths.invite_code, self.alice.id, payload)

                self.assertEqual(response.status_code, 422)
                self.alice.refresh_from_db()
                self.assertEqual(self.alice.rsvp_status, RSVPStatus.NO_ANSWER)

    def test_update_guest_keeps_a_concurrent_admin_edit(self):
        def load_then_admin_edits(*args, **kwargs):
            guest = get_object_or_404(*args, **kwargs)
            # The admin fixes the surname after the view has loaded the guest.
            Guest.objects.filter(pk=guest.pk).update(last_name="Smith")
            return guest

        with mock.patch(
            "guests.api.get_object_or_404", side_effect=load_then_admin_edits
        ):
            response = self.put(
                self.smiths.invite_code,
                self.alice.id,
                {"rsvp_status": "ATTENDING", "dietary_notes": ""},
            )

        self.assertEqual(response.status_code, 200)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.last_name, "Smith")
        self.assertEqual(self.alice.rsvp_status, RSVPStatus.ATTENDING)

    def test_update_guest_saves_dietary_notes_of_500_characters(self):
        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "ATTENDING", "dietary_notes": "x" * 500},
        )

        self.assertEqual(response.status_code, 200)
        self.alice.refresh_from_db()
        self.assertEqual(len(self.alice.dietary_notes), 500)

    def test_update_guest_dietary_notes_over_500_characters_returns_422(self):
        response = self.put(
            self.smiths.invite_code,
            self.alice.id,
            {"rsvp_status": "ATTENDING", "dietary_notes": "x" * 501},
        )

        self.assertEqual(response.status_code, 422)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.dietary_notes, "")
