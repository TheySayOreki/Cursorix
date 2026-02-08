"""
URL configuration for gesture_controller project.
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('api/', include('gesture_api.urls')),
]
