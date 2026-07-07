from django.db import models
from django.contrib.auth.models import User

class UserGestureConfig(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='gesture_config')
    sensitivity = models.IntegerField(default=50)
    
    # Calibration bounding box fields (normalized 0.0 to 1.0 coordinates)
    calib_x_min = models.FloatField(default=0.0)
    calib_x_max = models.FloatField(default=1.0)
    calib_y_min = models.FloatField(default=0.0)
    calib_y_max = models.FloatField(default=1.0)
    
    # Store dynamic gesture assignments mapping gesture keys to actions
    # Default mappings:
    # point -> cursor
    # pinch -> left_click
    # two_fingers -> right_click
    # open_hand -> scroll
    # fist -> drag
    gesture_mappings = models.JSONField(default=dict)

    def __str__(self):
        return f"Config for {self.user.username}"
