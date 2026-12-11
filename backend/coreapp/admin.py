from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import *
admin.site.register(User,UserAdmin)
for m in [DonorProfile,BloodRequest,ContactRequest,Message,Notification]: admin.site.register(m)
