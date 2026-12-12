from django.conf import settings
from ninja import NinjaAPI

api = NinjaAPI(openapi_url="/openapi.json" if settings.DEBUG else None)
