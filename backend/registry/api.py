import uuid

from django.shortcuts import get_object_or_404
from ninja import ModelSchema, Router, Schema, Status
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
    claimed_by_me: bool

    class Meta:
        model = RegistryItem
        exclude = ["claimed_invitation"]

    @staticmethod
    def resolve_claimed(obj):
        return obj.claimed_invitation_id is not None

    @staticmethod
    def resolve_claimed_by_me(obj, context):
        return obj.claimed_invitation_id == context["request"].auth.id


@router.get("/items", response=list[RegistryItemOut])
def get_items(request):
    return RegistryItem.objects.all()


@router.put(
    "/items/{int:item_id}/claim",
    response={204: None, 409: Message},
)
def claim_item(request, item_id: int):
    claimed = RegistryItem.objects.filter(
        id=item_id, claimed_invitation__isnull=True
    ).update(claimed_invitation=request.auth)
    if not claimed:
        item = get_object_or_404(RegistryItem, id=item_id)
        if item.claimed_invitation_id != request.auth.id:
            return Status(409, {"message": "This item has already been claimed"})
    return Status(204, None)


@router.delete("/items/{int:item_id}/claim", response={204: None, 403: Message})
def unclaim_item(request, item_id: int):
    item = get_object_or_404(RegistryItem, id=item_id)
    if item.claimed_invitation_id not in (None, request.auth.id):
        return Status(403, {"message": "This item was claimed by someone else"})
    RegistryItem.objects.filter(id=item_id, claimed_invitation=request.auth).update(
        claimed_invitation=None
    )
    return Status(204, None)
