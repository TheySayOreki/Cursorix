"""
API views for gesture control endpoints, user authentication, and profile config.
"""
from django.http import JsonResponse, StreamingHttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth import authenticate, login as django_login, logout as django_logout
from django.contrib.auth.models import User
import json

from .gesture_engine import GestureEngine
from .models import UserGestureConfig

# Global gesture engine instance
gesture_engine = GestureEngine()

DEFAULT_MAPPINGS = {
    "point": "cursor",
    "pinch": "left_click",
    "two_fingers": "right_click",
    "open_hand": "scroll",
    "fist": "drag",
}

def get_user_config(user):
    """Retrieve or create default gesture config for a user."""
    config, created = UserGestureConfig.objects.get_or_create(
        user=user,
        defaults={
            "sensitivity": 50,
            "calib_x_min": 0.0,
            "calib_x_max": 1.0,
            "calib_y_min": 0.0,
            "calib_y_max": 1.0,
            "gesture_mappings": DEFAULT_MAPPINGS
        }
    )
    return config

@csrf_exempt
@require_http_methods(["POST"])
def start_tracking(request):
    """Start gesture tracking, loading user config if logged in."""
    try:
        # Check authentication and load profile settings
        if request.user.is_authenticated:
            config = get_user_config(request.user)
            gesture_engine.set_config(
                sensitivity=config.sensitivity,
                calib_x_min=config.calib_x_min,
                calib_x_max=config.calib_x_max,
                calib_y_min=config.calib_y_min,
                calib_y_max=config.calib_y_max,
                gesture_mappings=config.gesture_mappings
            )
        else:
            # Fallback to guest defaults
            gesture_engine.set_config(
                sensitivity=50,
                calib_x_min=0.0,
                calib_x_max=1.0,
                calib_y_min=0.0,
                calib_y_max=1.0,
                gesture_mappings=DEFAULT_MAPPINGS
            )

        success = gesture_engine.start()
        if success:
            return JsonResponse({
                'success': True,
                'message': 'Gesture tracking started'
            })
        else:
            return JsonResponse({
                'success': False,
                'message': 'Failed to start tracking. Camera may be in use.'
            }, status=400)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error starting tracking: {str(e)}'
        }, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def stop_tracking(request):
    """Stop gesture tracking."""
    try:
        gesture_engine.stop()
        return JsonResponse({
            'success': True,
            'message': 'Gesture tracking stopped'
        })
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error stopping tracking: {str(e)}'
        }, status=500)

@require_http_methods(["GET"])
def get_status(request):
    """Get current system status."""
    try:
        status = gesture_engine.get_status()
        return JsonResponse(status)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error getting status: {str(e)}'
        }, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def update_sensitivity(request):
    """Update sensitivity, persisting to user profile if authenticated."""
    try:
        body = request.body or b'{}'
        data = json.loads(body)
        sensitivity = data.get('sensitivity', 50)
        
        if not isinstance(sensitivity, (int, float)) or sensitivity < 10 or sensitivity > 100:
            return JsonResponse({
                'success': False,
                'message': 'Sensitivity must be between 10 and 100'
            }, status=400)
        
        gesture_engine.set_sensitivity(sensitivity)

        if request.user.is_authenticated:
            config = get_user_config(request.user)
            config.sensitivity = sensitivity
            config.save()

        return JsonResponse({
            'success': True,
            'message': f'Sensitivity updated to {sensitivity}%',
            'sensitivity': sensitivity
        })
    except json.JSONDecodeError:
        return JsonResponse({
            'success': False,
            'message': 'Invalid JSON data'
        }, status=400)
    except Exception as e:
        return JsonResponse({
            'success': False,
            'message': f'Error updating sensitivity: {str(e)}'
        }, status=500)

def camera_stream(request):
    """Stream camera feed as MJPEG."""
    response = StreamingHttpResponse(
        gesture_engine.get_camera_stream(),
        content_type='multipart/x-mixed-replace; boundary=frame'
    )
    response['Cache-Control'] = 'no-store, no-cache, must-revalidate'
    response['Pragma'] = 'no-cache'
    return response

# --- New Authentication Views ---

@csrf_exempt
@require_http_methods(["POST"])
def auth_signup(request):
    """Register a new user and log them in."""
    try:
        data = json.loads(request.body)
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        
        if not username or not password or not email:
            return JsonResponse({'success': False, 'message': 'Username, email and password required'}, status=400)
            
        if User.objects.filter(username=username).exists():
            return JsonResponse({'success': False, 'message': 'Username already exists'}, status=400)
            
        user = User.objects.create_user(username=username, email=email, password=password)
        django_login(request, user)
        
        # Initialize default config
        get_user_config(user)
        
        return JsonResponse({
            'success': True,
            'message': 'Signup successful',
            'user': {'username': user.username, 'email': user.email}
        })
    except Exception as e:
        return JsonResponse({'success': False, 'message': str(e)}, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def auth_login(request):
    """Login an existing user."""
    try:
        data = json.loads(request.body)
        username = data.get('username')
        password = data.get('password')
        
        user = authenticate(username=username, password=password)
        if user is not None:
            django_login(request, user)
            return JsonResponse({
                'success': True,
                'message': 'Login successful',
                'user': {'username': user.username, 'email': user.email}
            })
        else:
            return JsonResponse({'success': False, 'message': 'Invalid credentials'}, status=401)
    except Exception as e:
        return JsonResponse({'success': False, 'message': str(e)}, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def auth_logout(request):
    """Logout current user."""
    try:
        django_logout(request)
        return JsonResponse({'success': True, 'message': 'Logged out successfully'})
    except Exception as e:
        return JsonResponse({'success': False, 'message': str(e)}, status=500)

@require_http_methods(["GET"])
def auth_me(request):
    """Get active user session status."""
    if request.user.is_authenticated:
        return JsonResponse({
            'authenticated': True,
            'user': {'username': request.user.username, 'email': request.user.email}
        })
    return JsonResponse({'authenticated': False})

# --- New Configuration Views ---

@require_http_methods(["GET"])
def get_config(request):
    """Get the current configuration of the logged in user or guest defaults."""
    try:
        if request.user.is_authenticated:
            config = get_user_config(request.user)
            return JsonResponse({
                'success': True,
                'sensitivity': config.sensitivity,
                'calib_x_min': config.calib_x_min,
                'calib_x_max': config.calib_x_max,
                'calib_y_min': config.calib_y_min,
                'calib_y_max': config.calib_y_max,
                'gesture_mappings': config.gesture_mappings
            })
        else:
            return JsonResponse({
                'success': True,
                'sensitivity': 50,
                'calib_x_min': 0.0,
                'calib_x_max': 1.0,
                'calib_y_min': 0.0,
                'calib_y_max': 1.0,
                'gesture_mappings': DEFAULT_MAPPINGS
            })
    except Exception as e:
        return JsonResponse({'success': False, 'message': str(e)}, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def save_config(request):
    """Save user configurations (sensitivity & dynamic mappings)."""
    try:
        if not request.user.is_authenticated:
            return JsonResponse({'success': False, 'message': 'Login required'}, status=401)
            
        data = json.loads(request.body)
        config = get_user_config(request.user)
        
        if 'sensitivity' in data:
            config.sensitivity = int(data['sensitivity'])
            gesture_engine.set_sensitivity(config.sensitivity)
            
        if 'gesture_mappings' in data:
            config.gesture_mappings = data['gesture_mappings']
            
        config.save()
        
        # Dynamic engine update if running
        gesture_engine.set_config(
            sensitivity=config.sensitivity,
            calib_x_min=config.calib_x_min,
            calib_x_max=config.calib_x_max,
            calib_y_min=config.calib_y_min,
            calib_y_max=config.calib_y_max,
            gesture_mappings=config.gesture_mappings
        )
        
        return JsonResponse({
            'success': True,
            'message': 'Configuration saved successfully',
            'config': {
                'sensitivity': config.sensitivity,
                'gesture_mappings': config.gesture_mappings
            }
        })
    except Exception as e:
        return JsonResponse({'success': False, 'message': str(e)}, status=500)

@csrf_exempt
@require_http_methods(["POST"])
def save_calibration(request):
    """Persist custom bounding box calibration limits."""
    try:
        data = json.loads(request.body)
        calib_x_min = float(data.get('calib_x_min', 0.0))
        calib_x_max = float(data.get('calib_x_max', 1.0))
        calib_y_min = float(data.get('calib_y_min', 0.0))
        calib_y_max = float(data.get('calib_y_max', 1.0))
        
        # Validate boundary layout sanity
        if calib_x_min >= calib_x_max or calib_y_min >= calib_y_max:
            return JsonResponse({'success': False, 'message': 'Invalid calibration limits'}, status=400)
            
        if request.user.is_authenticated:
            config = get_user_config(request.user)
            config.calib_x_min = calib_x_min
            config.calib_x_max = calib_x_max
            config.calib_y_min = calib_y_min
            config.calib_y_max = calib_y_max
            config.save()
            
            gesture_engine.set_config(
                sensitivity=config.sensitivity,
                calib_x_min=calib_x_min,
                calib_x_max=calib_x_max,
                calib_y_min=calib_y_min,
                calib_y_max=calib_y_max,
                gesture_mappings=config.gesture_mappings
            )
        else:
            gesture_engine.set_config(
                sensitivity=50,
                calib_x_min=calib_x_min,
                calib_x_max=calib_x_max,
                calib_y_min=calib_y_min,
                calib_y_max=calib_y_max,
                gesture_mappings=DEFAULT_MAPPINGS
            )
            
        return JsonResponse({'success': True, 'message': 'Calibration complete'})
    except Exception as e:
        return JsonResponse({'success': False, 'message': str(e)}, status=500)
