import uuid
from typing import Annotated, Literal

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import Field, ModelSchema, Router, Schema
from pydantic import AfterValidator

from .models import Guest, Invitation, RSVPStatus

router = Router()


def check_email(value: str) -> str:
    # The same check EmailField uses in the admin. Pydantic turns a
    # ValueError into a 422, but not Django's ValidationError.
    try:
        validate_email(value)
    except ValidationError as error:
        raise ValueError(error.messages[0]) from error
    return value


class InvitationIn(Schema):
    email: Annotated[str, AfterValidator(check_email)] = Field(
        max_length=254  # The column's max_length.
    )


class GuestIn(Schema):
    # NO_ANSWER means the guest hasn't replied, so a reply can't set it.
    rsvp_status: Literal[RSVPStatus.ATTENDING, RSVPStatus.DECLINED]
    dietary_notes: str = Field(max_length=500)  # The frontend's limit too.


class GuestOut(ModelSchema):
    class Meta:
        model = Guest
        fields = [
            "id",
            "first_name",
            "last_name",
            "rsvp_status",
            "dietary_notes",
        ]


class InvitationOut(ModelSchema):
    guests: list[GuestOut]

    class Meta:
        model = Invitation
        fields = ["name", "email"]


@router.get("/invitation/{uuid:invite_code}", response=InvitationOut)
def invitation(request, invite_code: uuid.UUID):
    return get_object_or_404(Invitation, invite_code=invite_code)


@router.put("/invitation/{uuid:invite_code}", response=InvitationOut)
def update_invitation(request, invite_code: uuid.UUID, payload: InvitationIn):
    invitation = get_object_or_404(Invitation, invite_code=invite_code)
    data = payload.dict()
    for attr, value in data.items():
        setattr(invitation, attr, value)
    invitation.save(update_fields=list(data))
    return invitation


@router.put("/invitation/{uuid:invite_code}/guest/{int:guest_id}", response=GuestOut)
def update_guest(request, invite_code: uuid.UUID, guest_id: int, payload: GuestIn):
    guest = get_object_or_404(Guest, id=guest_id, invitation__invite_code=invite_code)
    data = payload.dict()
    for attr, value in data.items():
        setattr(guest, attr, value)
    guest.responded_at = timezone.now()
    guest.save(update_fields=[*data, "responded_at"])
    return guest
