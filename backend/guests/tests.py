from django.db.models import ProtectedError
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
            },
        )

    def test_get_invitation_unknown_code_returns_404(self):
        response = self.client.get(self.url("NOTACODE"))

        self.assertEqual(response.status_code, 404)
