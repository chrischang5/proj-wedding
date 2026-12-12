from django.contrib import admin
from django.urls import include, path

from core.views import health

from .api import api

urlpatterns = [
    path("api/", api.urls),
    path("guests/", include("guests.urls")),
    path("admin/", admin.site.urls),
    path("health", health),
]
