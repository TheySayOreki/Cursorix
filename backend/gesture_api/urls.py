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
    
    # Auth Endpoints
    path('auth/signup/', views.auth_signup, name='auth_signup'),
    path('auth/login/', views.auth_login, name='auth_login'),
    path('auth/logout/', views.auth_logout, name='auth_logout'),
    path('auth/me/', views.auth_me, name='auth_me'),
    
    # Config Endpoints
    path('config/', views.get_config, name='get_config'),
    path('config/save/', views.save_config, name='save_config'),
    path('config/calibrate/', views.save_calibration, name='save_calibration'),
]
