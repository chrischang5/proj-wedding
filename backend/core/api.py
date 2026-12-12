from django.conf import settings
from ninja import NinjaAPI

from guests.api import router as guests_router

api = NinjaAPI(openapi_url="/openapi.json" if settings.DEBUG else None)
api.add_router("/", guests_router)
