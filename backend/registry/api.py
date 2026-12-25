import uuid

from django.shortcuts import get_object_or_404

from ninja import ModelSchema, Router, Status, Schema
from ninja.security import HttpBearer

from invitation.models import Invitation

from .models import RegistryItem


class AuthBearer(HttpBearer):
    def authenticate(self, request, token):
        try:
            invite_code = uuid.UUID(token)
        except ValueError:
            return None
        return Invitation.objects.filter(invite_code=invite_code).first()


router = Router(auth=AuthBearer(), tags=["Registry"])


class Message(Schema):
    message: str


class RegistryItemOut(ModelSchema):
    claimed: bool

    class Meta:
        model = RegistryItem
        exclude = ["claimed_invitation"]

    @staticmethod
    def resolve_claimed(obj):
        return obj.claimed_invitation_id is not None


@router.get("/items", response=list[RegistryItemOut])
def get_items(request):
    return RegistryItem.objects.all()
