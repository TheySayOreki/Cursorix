"""
API views for gesture control endpoints.
"""
from django.http import JsonResponse, StreamingHttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json

from .gesture_engine import GestureEngine


# Global gesture engine instance
gesture_engine = GestureEngine()


@csrf_exempt
@require_http_methods(["POST"])
def start_tracking(request):
    """Start gesture tracking."""
    try:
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
    """Update cursor movement sensitivity."""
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
