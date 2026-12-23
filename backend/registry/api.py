from .models import RegistryItem
from ninja import ModelSchema, Router


router = Router(tags=["Registry"])


class RegistryItemOut(ModelSchema):
    class Meta:
        model = RegistryItem
        exclude = ["claimed_invitation"]


@router.get("/items", response=list[RegistryItemOut])
def get_items(request):
    return RegistryItem.objects.all()
