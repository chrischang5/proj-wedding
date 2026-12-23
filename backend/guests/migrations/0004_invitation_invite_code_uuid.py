import uuid

from django.db import migrations, models


def give_every_invitation_a_uuid(apps, schema_editor):
    Invitation = apps.get_model("guests", "Invitation")
    for invitation in Invitation.objects.all():
        invitation.invite_code = uuid.uuid4().hex
        invitation.save(update_fields=["invite_code"])


class Migration(migrations.Migration):
    dependencies = [
        ("guests", "0003_invitation_invite_code_valid"),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="invitation",
            name="invitation_invite_code_valid",
        ),
        migrations.RunPython(give_every_invitation_a_uuid),
        migrations.AlterField(
            model_name="invitation",
            name="invite_code",
            field=models.UUIDField(default=uuid.uuid4, unique=True),
        ),
    ]
