from django.conf import settings
from ninja import NinjaAPI

from invitation.api import router as invitation_router
from registry.api import router as registry_router

api = NinjaAPI(openapi_url="/openapi.json" if settings.DEBUG else None)
api.add_router("/invitation", invitation_router)
api.add_router("/registry", registry_router)
