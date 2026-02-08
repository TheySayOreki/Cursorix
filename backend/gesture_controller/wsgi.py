"""
WSGI config for gesture_controller project.
"""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'gesture_controller.settings')

application = get_wsgi_application()
