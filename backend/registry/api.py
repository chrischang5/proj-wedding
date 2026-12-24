import uuid

from ninja import ModelSchema, Router
from ninja.security import HttpBearer

from invitation.models import Invitation

from .models import RegistryItem

router = Router(tags=["Registry"])


class AuthBearer(HttpBearer):
    def authenticate(self, request, token):
        try:
            invite_code = uuid.UUID(token)
        except ValueError:
            return None
        return Invitation.objects.filter(invite_code=invite_code).first()


class RegistryItemOut(ModelSchema):
    claimed: bool

    class Meta:
        model = RegistryItem
        exclude = ["claimed_invitation"]

    @staticmethod
    def resolve_claimed(obj):
        return obj.claimed_invitation_id is not None


@router.get("/items", auth=AuthBearer(), response=list[RegistryItemOut])
def get_items(request):
    return RegistryItem.objects.all()
