from django.contrib import admin

from .models import Guest, Invitation

admin.site.register(Invitation)
admin.site.register(Guest)
