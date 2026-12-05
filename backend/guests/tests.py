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
