from django.contrib import admin
from django.urls import path

from core.views import health

from .api import api

urlpatterns = [
    path("api/", api.urls),
    path("admin/", admin.site.urls),
    path("health", health),
]
