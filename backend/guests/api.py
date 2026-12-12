from django.shortcuts import get_object_or_404
from ninja import ModelSchema, Router

from .models import Invitation

router = Router()


class InvitationOut(ModelSchema):
    class Meta:
        model = Invitation
        fields = ["name", "email"]


@router.get("/invitation/{invite_code}", response=InvitationOut)
def invitation(request, invite_code: str):
    return get_object_or_404(Invitation, invite_code=invite_code)
