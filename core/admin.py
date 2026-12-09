from django.contrib import admin
from .models import BloodRequest, Donor

@admin.register(Donor)
class DonorAdmin(admin.ModelAdmin):
    list_display = ["user", "blood_group", "verified", "available"]

admin.site.register(BloodRequest)

from .models import Event

@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ["created", "actor", "target", "action"]
    def has_add_permission(self, request): return False
    def has_change_permission(self, request, obj=None): return False
    def has_delete_permission(self, request, obj=None): return False
