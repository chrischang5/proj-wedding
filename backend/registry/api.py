import uuid

from ninja import ModelSchema, Router
from ninja.security import HttpBearer

from guests.models import Invitation

from .models import RegistryItem

router = Router(tags=["Registry"])


class AuthBearer(HttpBearer):
    param_name = "X-Invite-Code"

    def authenticate(self, request, token):
        try:
            invite_code = uuid.UUID(token)
        except ValueError:
            return None
        return Invitation.objects.filter(invite_code=invite_code).first()


class RegistryItemOut(ModelSchema):
    class Meta:
        model = RegistryItem
        exclude = ["claimed_invitation"]


@router.get("/items", auth=AuthBearer(), response=list[RegistryItemOut])
def get_items(request):
    return RegistryItem.objects.all()
