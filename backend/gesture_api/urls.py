"""
URL configuration for gesture_api app.
"""
from django.urls import path
from . import views

urlpatterns = [
    path('control/start/', views.start_tracking, name='start_tracking'),
    path('control/stop/', views.stop_tracking, name='stop_tracking'),
    path('status/', views.get_status, name='get_status'),
    path('sensitivity/', views.update_sensitivity, name='update_sensitivity'),
    path('camera/stream/', views.camera_stream, name='camera_stream'),
]
