from ninja import ModelSchema, Router

from .models import Invitation

router = Router()


class InvitationOut(ModelSchema):
    class Meta:
        model = Invitation
        fields = ["name", "email"]
