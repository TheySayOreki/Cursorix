"""
Gesture Engine - Core module for hand gesture detection and mouse control.
Uses OpenCV, MediaPipe, and PyAutoGUI.
Five gestures: cursor, left_click, right_click, drag, scroll.
Stable deterministic logic for college demo.
"""
import math
import cv2
import mediapipe as mp
import pyautogui
import numpy as np
import threading
import time
from collections import deque
import logging

# Disable PyAutoGUI failsafe for smoother operation
pyautogui.FAILSAFE = False
SCREEN_W, SCREEN_H = pyautogui.size()

logger = logging.getLogger(__name__)


def dist(a, b):
    """Euclidean distance between two landmarks (normalized 0-1)."""
    return math.hypot(a.x - b.x, a.y - b.y)


# Folded tolerance: finger considered folded if tip.y > pip.y - FOLD_TOLERANCE
FOLD_TOLERANCE = 0.02


def finger_up(lm, tip, pip):
    """True if finger is extended (tip above PIP in image coords)."""
    return lm[tip].y < lm[pip].y


def finger_folded(lm, tip, pip):
    """True if finger is folded (tip.y > pip.y - FOLD_TOLERANCE)."""
    return lm[tip].y > lm[pip].y - FOLD_TOLERANCE


def finger_states(lm):
    """Return dict of finger extended states. Thumb: lm[4].x > lm[3].x."""
    return {
        "index": finger_up(lm, 8, 6),
        "middle": finger_up(lm, 12, 10),
        "ring": finger_up(lm, 16, 14),
        "pinky": finger_up(lm, 20, 18),
        "thumb": lm[4].x > lm[3].x,
    }


def fist_folded(lm):
    """Closed fist: all four fingers folded (with tolerance). Requires 3 consecutive frames separately."""
    return (
        finger_folded(lm, 8, 6) and finger_folded(lm, 12, 10)
        and finger_folded(lm, 16, 14) and finger_folded(lm, 20, 18)
    )


class GestureEngine:
    """Main gesture detection and control engine."""
    
    def __init__(self):
        self.is_running = False
        self.camera = None
        self.thread = None
        self.lock = threading.Lock()
        
        # MediaPipe setup (model_complexity=0 for higher FPS)
        self.mp_hands = mp.solutions.hands
        self.hands = self.mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=1,
            model_complexity=0,
            min_detection_confidence=0.7,
            min_tracking_confidence=0.5,
        )
        self.mp_drawing = mp.solutions.drawing_utils
        self.debug_draw = False
        
        # Control parameters
        self.sensitivity = 50  # 10-100, default 50
        self.current_gesture = "idle"
        self.fps = 0
        self.camera_connected = False
        
        # Gesture state (deterministic demo logic)
        self.prev_x = 0.0
        self.prev_y = 0.0
        self.last_click = 0.0
        self.prev_index_y = None  # for scroll delta
        self._is_dragging = False
        self._drag_consecutive_frames = 0  # require 3 before activating drag
        self._drag_lock_until = 0.0  # 0.5s lock after drag starts to prevent flicker
        
        # Screen dimensions (refresh on start if needed)
        self.screen_width, self.screen_height = pyautogui.size()
        
        # FPS calculation and skip-frame processing
        self.frame_times = deque(maxlen=30)
        self.last_frame_time = time.time()
        self._frame_count = 0
        self._last_processed_frame = None  # for stream when skipping process

        # Camera frame buffer for streaming
        self.current_frame = None
        self.frame_lock = threading.Lock()

        # Cursor move threshold: skip pyautogui.moveTo if delta smaller (FPS)
        self._cursor_move_threshold = 2
    
    def start(self):
        """Start the gesture tracking engine."""
        with self.lock:
            if self.is_running:
                return False
            
            try:
                # Initialize camera
                self.camera = cv2.VideoCapture(0)
                if not self.camera.isOpened():
                    logger.error("Failed to open camera")
                    return False
                
                # Set camera properties (3=width, 4=height for lower latency/FPS)
                self.camera.set(3, 640)
                self.camera.set(4, 480)
                self.camera.set(cv2.CAP_PROP_FPS, 30)
                
                self.camera_connected = True
                self.is_running = True
                self.screen_width, self.screen_height = pyautogui.size()

                # Start background thread
                self.thread = threading.Thread(target=self._run_loop, daemon=True)
                self.thread.start()
                
                logger.info("Gesture engine started")
                return True
                
            except Exception as e:
                logger.error(f"Error starting gesture engine: {e}")
                if self.camera:
                    self.camera.release()
                    self.camera = None
                return False
    
    def stop(self):
        """Stop the gesture tracking engine."""
        with self.lock:
            if not self.is_running:
                return
            
            self.is_running = False
        
        # Wait for thread to finish (outside lock to avoid deadlock)
        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=2.0)
        
        with self.lock:
            # Release camera
            if self.camera:
                try:
                    self.camera.release()
                except Exception as e:
                    logger.warning(f"Error releasing camera: {e}")
                self.camera = None
            self.thread = None
            self.camera_connected = False
            self.current_gesture = "idle"
            self.fps = 0
            self.prev_x = 0.0
            self.prev_y = 0.0
            self.last_click = 0.0
            self.prev_index_y = None
            self._is_dragging = False
            self._drag_consecutive_frames = 0
            self._drag_lock_until = 0.0
            self._last_processed_frame = None
            self._frame_count = 0
            with self.frame_lock:
                self.current_frame = None
            
            logger.info("Gesture engine stopped")
    
    def _run_loop(self):
        """Main processing loop running in background thread."""
        while self.is_running:
            try:
                if self.camera is None:
                    time.sleep(0.1)
                    continue
                frame_start = time.time()
                
                # Capture frame
                ret, frame = self.camera.read()
                if not ret:
                    logger.warning("Failed to read frame from camera")
                    time.sleep(0.1)
                    continue
                
                # Flip frame horizontally for mirror effect
                frame = cv2.flip(frame, 1)

                # Process every second frame for FPS (reuse last for stream when skipping)
                self._frame_count += 1
                if self._frame_count % 2 != 0:
                    with self.frame_lock:
                        if self._last_processed_frame is not None:
                            self.current_frame = self._last_processed_frame.copy()
                    frame_time = time.time() - frame_start
                    self.frame_times.append(frame_time)
                    self.fps = int(1.0 / np.mean(self.frame_times)) if self.frame_times else 0
                    time.sleep(max(0, 0.033 - frame_time))
                    continue

                # Process gesture
                processed_frame, gesture = self._process_frame(frame)
                self._last_processed_frame = processed_frame

                # Update current frame for streaming
                with self.frame_lock:
                    self.current_frame = processed_frame.copy()
                
                # Calculate FPS
                frame_time = time.time() - frame_start
                self.frame_times.append(frame_time)
                self.fps = int(1.0 / np.mean(self.frame_times)) if self.frame_times else 0
                
                # Small delay to maintain ~30 FPS
                time.sleep(max(0, 0.033 - frame_time))
                
            except Exception as e:
                logger.error(f"Error in gesture loop: {e}")
                time.sleep(0.1)
    
    def _process_frame(self, frame):
        """Process a single frame and detect gestures."""
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.hands.process(rgb_frame)
        gesture = "idle"

        if results.multi_hand_landmarks:
            hand_landmarks = results.multi_hand_landmarks[0]
            # Landmark drawing always on (green hand skeleton)
            mp.solutions.drawing_utils.draw_landmarks(
                frame,
                hand_landmarks,
                mp.solutions.hands.HAND_CONNECTIONS,
                landmark_drawing_spec=mp.solutions.drawing_styles.get_default_hand_landmarks_style(),
                connection_drawing_spec=mp.solutions.drawing_styles.get_default_hand_connections_style(),
            )

            lm = hand_landmarks.landmark
            fs = finger_states(lm)
            index = lm[8]
            thumb = lm[4]
            now = time.monotonic()

            # 0.5s drag lock: once drag started, don't release until lock expires
            if self._is_dragging and now < self._drag_lock_until:
                wrist = lm[0]
                wx = max(0, min(self.screen_width, int(wrist.x * self.screen_width)))
                wy = max(0, min(self.screen_height, int(wrist.y * self.screen_height)))
                pyautogui.moveTo(wx, wy)
                self.current_gesture = "drag"
                cv2.putText(frame, "DRAG", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
                return frame, "drag"

            # 1) Cursor move: index extended, others folded
            if fs["index"] and not fs["middle"] and not fs["ring"] and not fs["pinky"]:
                self._drag_consecutive_frames = 0
                x = index.x * self.screen_width
                y = index.y * self.screen_height
                if self.prev_x == 0 and self.prev_y == 0:
                    self.prev_x, self.prev_y = x, y
                x = self.prev_x * 0.7 + x * 0.3
                y = self.prev_y * 0.7 + y * 0.3
                self.prev_x, self.prev_y = x, y
                xi = max(0, min(self.screen_width, int(x)))
                yi = max(0, min(self.screen_height, int(y)))
                cur_x, cur_y = pyautogui.position()
                if abs(xi - cur_x) >= self._cursor_move_threshold or abs(yi - cur_y) >= self._cursor_move_threshold:
                    pyautogui.moveTo(xi, yi)
                gesture = "cursor"

            # 2) Left click: thumb tip close to index tip
            elif dist(index, thumb) < 0.05:
                self._drag_consecutive_frames = 0
                if now - self.last_click > 0.4:
                    pyautogui.click()
                    self.last_click = now
                gesture = "left_click"

            # 3a) Scroll: open palm — index, middle, ring, pinky extended (no overlap with right click)
            elif fs["index"] and fs["middle"] and fs["ring"] and fs["pinky"]:
                self._drag_consecutive_frames = 0
                if self.prev_index_y is not None:
                    dy = index.y - self.prev_index_y
                    pyautogui.scroll(int(-dy * 600))
                self.prev_index_y = index.y
                gesture = "scroll"

            # 3b) Right click: index + middle extended, ring folded, pinky folded (thumb ignored)
            elif fs["index"] and fs["middle"] and not fs["ring"] and not fs["pinky"]:
                self._drag_consecutive_frames = 0
                if now - self.last_click > 0.4:
                    pyautogui.rightClick()
                    self.last_click = now
                self.prev_index_y = None
                gesture = "right_click"

            # 4) Drag: closed fist (folded tolerance), 3 consecutive frames, then 0.5s lock
            elif fist_folded(lm):
                self._drag_consecutive_frames += 1
                if self._drag_consecutive_frames >= 3:
                    if not self._is_dragging:
                        pyautogui.mouseDown(button="left")
                        self._is_dragging = True
                        self._drag_lock_until = now + 0.5
                    wrist = lm[0]
                    wx = max(0, min(self.screen_width, int(wrist.x * self.screen_width)))
                    wy = max(0, min(self.screen_height, int(wrist.y * self.screen_height)))
                    pyautogui.moveTo(wx, wy)
                    gesture = "drag"
                else:
                    gesture = "idle"
            else:
                self._drag_consecutive_frames = 0
                if self._is_dragging and now >= self._drag_lock_until:
                    pyautogui.mouseUp(button="left")
                    self._is_dragging = False
                self.prev_index_y = None

            # Clear scroll state when not open palm
            if not (fs["index"] and fs["middle"] and fs["ring"] and fs["pinky"]):
                self.prev_index_y = None

            self.current_gesture = gesture
            cv2.putText(frame, self.current_gesture.upper(), (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        else:
            self.current_gesture = "idle"
            self.prev_index_y = None
            self._drag_consecutive_frames = 0
            if self._is_dragging:
                pyautogui.mouseUp(button="left")
                self._is_dragging = False

        return frame, self.current_gesture
    
    def set_sensitivity(self, sensitivity):
        """Update cursor movement sensitivity."""
        with self.lock:
            self.sensitivity = max(10, min(100, int(sensitivity)))
            logger.info(f"Sensitivity updated to {self.sensitivity}%")
    
    def get_status(self):
        """Get current system status."""
        with self.lock:
            return {
                'success': True,
                'is_active': self.is_running,
                'fps': self.fps,
                'camera_connected': self.camera_connected,
                'current_gesture': self.current_gesture,
                'sensitivity': self.sensitivity,
                'tracking_health': 'good' if self.fps > 20 else 'poor' if self.fps > 0 else 'inactive'
            }
    
    def get_camera_stream(self):
        """Generator function for MJPEG streaming. Stops when tracking is stopped."""
        while self.is_running:
            try:
                with self.frame_lock:
                    if self.current_frame is None:
                        # Send blank frame if no frame available
                        blank_frame = np.zeros((480, 640, 3), dtype=np.uint8)
                        _, buffer = cv2.imencode('.jpg', blank_frame)
                        frame_bytes = buffer.tobytes()
                    else:
                        # Encode frame as JPEG
                        _, buffer = cv2.imencode('.jpg', self.current_frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                        frame_bytes = buffer.tobytes()
                
                # Yield frame in MJPEG format (boundary must match content_type in view)
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
                
                time.sleep(0.033)  # ~30 FPS
                
            except Exception as e:
                if self.is_running:
                    logger.error(f"Error in camera stream: {e}")
                time.sleep(0.1)
