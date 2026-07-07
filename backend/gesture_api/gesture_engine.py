import math
import cv2
import mediapipe as mp
import pyautogui
import numpy as np
import threading
import time
import asyncio
import websockets
import json
from collections import deque
import logging

# Disable PyAutoGUI failsafe for smoother operation
pyautogui.FAILSAFE = False
SCREEN_W, SCREEN_H = pyautogui.size()

logger = logging.getLogger(__name__)

def dist(a, b):
    """Euclidean distance between two landmarks (normalized 0-1)."""
    return math.hypot(a.x - b.x, a.y - b.y)

FOLD_TOLERANCE = 0.02

def finger_up(lm, tip, pip):
    """True if finger is extended (tip above PIP in image coords)."""
    return lm[tip].y < lm[pip].y

def finger_folded(lm, tip, pip):
    """True if finger is folded (tip.y > pip.y - FOLD_TOLERANCE)."""
    return lm[tip].y > lm[pip].y - FOLD_TOLERANCE

def finger_states(lm):
    """Return dict of finger extended states."""
    return {
        "index": finger_up(lm, 8, 6),
        "middle": finger_up(lm, 12, 10),
        "ring": finger_up(lm, 16, 14),
        "pinky": finger_up(lm, 20, 18),
        "thumb": dist(lm[4], lm[5]) > 0.07,
    }

def fist_folded(lm):
    """Closed fist: all four fingers folded (with tolerance)."""
    return (
        finger_folded(lm, 8, 6) and finger_folded(lm, 12, 10)
        and finger_folded(lm, 16, 14) and finger_folded(lm, 20, 18)
    )

class LowPassFilter:
    """Standard first-order low pass filter."""
    def __init__(self, alpha):
        self.y = None
        self.s = None
        self.alpha = alpha

    def __call__(self, value):
        if self.y is None:
            s = value
            y = value
        else:
            s = self.alpha * value + (1.0 - self.alpha) * self.s
            y = s
        self.y = y
        self.s = s
        return y

class OneEuroFilter:
    """Dynamic low-pass filter with adaptive cutoff based on movement speed."""
    def __init__(self, freq, mincutoff=1.0, beta=0.0, dcutoff=1.0):
        self.freq = freq
        self.mincutoff = mincutoff
        self.beta = beta
        self.dcutoff = dcutoff
        self.x_filter = LowPassFilter(self._alpha(mincutoff))
        self.dx_filter = LowPassFilter(self._alpha(dcutoff))
        self.last_time = None

    def _alpha(self, cutoff):
        te = 1.0 / self.freq
        tau = 1.0 / (2 * math.pi * cutoff)
        return 1.0 / (1.0 + tau / te)

    def __call__(self, x, timestamp=None):
        if timestamp is not None and self.last_time is not None:
            dt = timestamp - self.last_time
            if dt > 0:
                self.freq = 1.0 / dt
        self.last_time = timestamp

        prev_x = self.x_filter.y
        dx = 0.0 if prev_x is None else (x - prev_x) * self.freq
        edx = self.dx_filter(dx)
        cutoff = self.mincutoff + self.beta * abs(edx)
        
        self.x_filter.alpha = self._alpha(cutoff)
        return self.x_filter(x)


class GestureEngine:
    """Main gesture detection, control, calibration, and WebSocket streaming engine."""
    
    def __init__(self):
        self.is_running = False
        self.camera = None
        self.thread = None
        self.lock = threading.Lock()
        
        # MediaPipe setup (max_num_hands=1 for single active hand mouse control)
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
        
        # User configurations (loaded dynamically from views.py)
        self.sensitivity = 50
        self.calib_x_min = 0.0
        self.calib_x_max = 1.0
        self.calib_y_min = 0.0
        self.calib_y_max = 1.0
        
        self.gesture_mappings = {
            "point": "cursor",
            "pinch": "left_click",
            "two_fingers": "right_click",
            "open_hand": "scroll",
            "fist": "drag"
        }
        
        # System states
        self.current_gesture = "idle"
        self.fps = 0
        self.camera_connected = False
        
        # Cursor tracking state
        self.prev_x = 0.0
        self.prev_y = 0.0
        self.last_click = 0.0
        self.prev_index_y = None
        self._is_dragging = False
        self._drag_consecutive_frames = 0
        self._drag_lock_until = 0.0
        
        # Initialize filter instances (freq=30Hz, mincutoff=0.05, beta=0.03)
        self.filter_x = OneEuroFilter(30.0, mincutoff=0.05, beta=0.03, dcutoff=1.0)
        self.filter_y = OneEuroFilter(30.0, mincutoff=0.05, beta=0.03, dcutoff=1.0)
        
        # Screen dimensions
        self.screen_width, self.screen_height = pyautogui.size()
        
        # FPS calculation
        self.frame_times = deque(maxlen=30)
        self._frame_count = 0
        self._last_processed_frame = None

        # Camera frame buffer for streaming
        self.current_frame = None
        self.frame_lock = threading.Lock()
        self._cursor_move_threshold = 2

        # Standalone WebSockets server
        self.ws_thread = None
        self.ws_loop = None
        self.ws_server = None
        self.connected_ws_clients = set()
        self.ws_lock = threading.Lock()
    
    def set_config(self, sensitivity, calib_x_min, calib_x_max, calib_y_min, calib_y_max, gesture_mappings):
        """Update configurations dynamically."""
        with self.lock:
            self.sensitivity = int(sensitivity)
            self.calib_x_min = float(calib_x_min)
            self.calib_x_max = float(calib_x_max)
            self.calib_y_min = float(calib_y_min)
            self.calib_y_max = float(calib_y_max)
            self.gesture_mappings = gesture_mappings
            logger.info("Gesture engine configurations updated.")

    def set_sensitivity(self, sensitivity):
        """Update cursor movement sensitivity."""
        with self.lock:
            self.sensitivity = max(10, min(100, int(sensitivity)))

    def start(self):
        """Start the gesture tracking engine and WebSocket server."""
        with self.lock:
            if self.is_running:
                return False
            
            try:
                # Initialize camera
                self.camera = cv2.VideoCapture(0)
                if not self.camera.isOpened():
                    logger.error("Failed to open camera")
                    return False
                
                self.camera.set(3, 640)
                self.camera.set(4, 480)
                self.camera.set(cv2.CAP_PROP_FPS, 30)
                
                self.camera_connected = True
                self.is_running = True
                self.screen_width, self.screen_height = pyautogui.size()

                # Reset coordinate filters
                self.filter_x = OneEuroFilter(30.0, mincutoff=0.05, beta=0.03, dcutoff=1.0)
                self.filter_y = OneEuroFilter(30.0, mincutoff=0.05, beta=0.03, dcutoff=1.0)

                # Start background engine loop thread
                self.thread = threading.Thread(target=self._run_loop, daemon=True)
                self.thread.start()
                
                # Start WebSocket broadcaster
                self._start_ws_server()
                
                logger.info("Gesture engine started with WS server on port 8001")
                return True
                
            except Exception as e:
                logger.error(f"Error starting gesture engine: {e}")
                if self.camera:
                    self.camera.release()
                    self.camera = None
                return False
    
    def stop(self):
        """Stop the gesture tracking engine and WebSocket server."""
        with self.lock:
            if not self.is_running:
                return
            
            self.is_running = False
        
        # Wait for engine thread
        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=2.0)
        
        # Stop WebSockets server
        self._stop_ws_server()
        
        with self.lock:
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
            
            logger.info("Gesture engine and WS server stopped")

    def _start_ws_server(self):
        """Host standalone WebSocket server on port 8001."""
        self.ws_loop = asyncio.new_event_loop()
        
        async def handler(websocket):
            with self.ws_lock:
                self.connected_ws_clients.add(websocket)
            try:
                async for message in websocket:
                    pass  # Keep channel open
            except websockets.exceptions.ConnectionClosed:
                pass
            finally:
                with self.ws_lock:
                    if websocket in self.connected_ws_clients:
                        self.connected_ws_clients.remove(websocket)

        async def serve():
            self.ws_server = await websockets.serve(handler, '0.0.0.0', 8001)
            await self.ws_server.wait_closed()

        def run_loop(loop):
            asyncio.set_event_loop(loop)
            loop.run_until_complete(serve())

        self.ws_thread = threading.Thread(target=run_loop, args=(self.ws_loop,), daemon=True)
        self.ws_thread.start()

    def _stop_ws_server(self):
        """Close WebSocket server."""
        if self.ws_server:
            async def close_ws():
                self.ws_server.close()
                await self.ws_server.wait_closed()
            if self.ws_loop:
                future = asyncio.run_coroutine_threadsafe(close_ws(), self.ws_loop)
                try:
                    future.result(timeout=2.0)
                except Exception:
                    pass
                self.ws_loop.call_soon_threadsafe(self.ws_loop.stop())
        
        self.ws_server = None
        self.ws_loop = None
        self.ws_thread = None
        with self.ws_lock:
            self.connected_ws_clients = set()

    def broadcast_ws(self, data):
        """Broadcast hand landmarks to frontend clients thread-safely."""
        if not self.ws_loop or not self.connected_ws_clients:
            return
        
        async def _send():
            with self.ws_lock:
                clients = list(self.connected_ws_clients)
            if clients:
                message = json.dumps(data)
                await asyncio.gather(*[client.send(message) for client in clients], return_exceptions=True)
        
        asyncio.run_coroutine_threadsafe(_send(), self.ws_loop)

    def _run_loop(self):
        """Processing loop running in background thread."""
        while self.is_running:
            try:
                if self.camera is None:
                    time.sleep(0.1)
                    continue
                frame_start = time.time()
                
                ret, frame = self.camera.read()
                if not ret:
                    time.sleep(0.1)
                    continue
                
                frame = cv2.flip(frame, 1)
                self._frame_count += 1
                
                # Alternate frame processing for high performance
                if self._frame_count % 2 != 0:
                    with self.frame_lock:
                        if self._last_processed_frame is not None:
                            self.current_frame = self._last_processed_frame.copy()
                    frame_time = time.time() - frame_start
                    self.frame_times.append(frame_time)
                    self.fps = int(1.0 / np.mean(self.frame_times)) if self.frame_times else 0
                    time.sleep(max(0, 0.033 - frame_time))
                    continue

                processed_frame, gesture = self._process_frame(frame)
                self._last_processed_frame = processed_frame

                with self.frame_lock:
                    self.current_frame = processed_frame.copy()
                
                frame_time = time.time() - frame_start
                self.frame_times.append(frame_time)
                self.fps = int(1.0 / np.mean(self.frame_times)) if self.frame_times else 0
                time.sleep(max(0, 0.033 - frame_time))
                
            except Exception as e:
                logger.error(f"Error in gesture loop: {e}")
                time.sleep(0.1)

    def _process_frame(self, frame):
        """Processes webcam image, matches gestures dynamically, and streams data."""
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.hands.process(rgb_frame)
        gesture = "idle"

        ws_landmarks = []
        hand_lms_list = []

        if results.multi_hand_landmarks:
            for idx, hand_landmarks in enumerate(results.multi_hand_landmarks):
                # Standard skeleton overlay drawing
                self.mp_drawing.draw_landmarks(
                    frame,
                    hand_landmarks,
                    self.mp_hands.HAND_CONNECTIONS,
                    landmark_drawing_spec=mp.solutions.drawing_styles.get_default_hand_landmarks_style(),
                    connection_drawing_spec=mp.solutions.drawing_styles.get_default_hand_connections_style(),
                )
                
                lm = hand_landmarks.landmark
                hand_lms_list.append(lm)
                
                # Fetch handedness
                handedness_label = "Unknown"
                if results.multi_handedness and idx < len(results.multi_handedness):
                    handedness_label = results.multi_handedness[idx].classification[0].label
                
                ws_landmarks.append({
                    "label": handedness_label,
                    "points": [{"x": l.x, "y": l.y, "z": l.z} for l in lm]
                })

            # Execute standard gesture execution on Primary Hand (Hand 0)
            primary_lm = hand_lms_list[0]
            fs = finger_states(primary_lm)
            index = primary_lm[8]
            thumb = primary_lm[4]
            now = time.monotonic()

            # Classify raw physical state
            physical_state = "idle"
            
            # Pinch check
            if dist(index, thumb) < 0.05:
                physical_state = "pinch"
            # Point check
            elif fs["index"] and not fs["middle"] and not fs["ring"] and not fs["pinky"]:
                physical_state = "point"
            # Two fingers check
            elif fs["index"] and fs["middle"] and not fs["ring"] and not fs["pinky"]:
                physical_state = "two_fingers"
            # Open Hand check
            elif fs["index"] and fs["middle"] and fs["ring"] and fs["pinky"]:
                physical_state = "open_hand"
            # Fist check
            elif fist_folded(primary_lm):
                physical_state = "fist"

            # Lookup configuration action
            action = self.gesture_mappings.get(physical_state, "idle")

            # 0.5s drag lock safety
            if self._is_dragging and now < self._drag_lock_until:
                wrist = primary_lm[0]
                wx, wy = self._map_coordinates(wrist.x, wrist.y)
                
                # Apply One-Euro filter for smooth drag
                now_time = time.monotonic()
                wx_smoothed = self.filter_x(wx, now_time)
                wy_smoothed = self.filter_y(wy, now_time)
                
                pyautogui.moveTo(int(wx_smoothed), int(wy_smoothed))
                self.current_gesture = "drag"
                cv2.putText(frame, "DRAG", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
                self._broadcast_state(ws_landmarks)
                return frame, "drag"

            # Execute mapped action
            if action == "cursor":
                self._drag_consecutive_frames = 0
                x_mapped, y_mapped = self._map_coordinates(index.x, index.y)
                
                # Apply One-Euro filter for ultra-smooth movement
                now_time = time.monotonic()
                x_smoothed = self.filter_x(x_mapped, now_time)
                y_smoothed = self.filter_y(y_mapped, now_time)
                
                cur_x, cur_y = pyautogui.position()
                if abs(x_smoothed - cur_x) >= self._cursor_move_threshold or abs(y_smoothed - cur_y) >= self._cursor_move_threshold:
                    pyautogui.moveTo(int(x_smoothed), int(y_smoothed))
                gesture = "cursor"

            elif action == "left_click":
                self._drag_consecutive_frames = 0
                if now - self.last_click > 0.4:
                    pyautogui.click()
                    self.last_click = now
                gesture = "left_click"

            elif action == "right_click":
                self._drag_consecutive_frames = 0
                if now - self.last_click > 0.4:
                    pyautogui.rightClick()
                    self.last_click = now
                self.prev_index_y = None
                gesture = "right_click"

            elif action == "scroll":
                self._drag_consecutive_frames = 0
                if self.prev_index_y is not None:
                    dy = index.y - self.prev_index_y
                    pyautogui.scroll(int(-dy * 600))
                self.prev_index_y = index.y
                gesture = "scroll"

            elif action == "drag":
                self._drag_consecutive_frames += 1
                if self._drag_consecutive_frames >= 3:
                    if not self._is_dragging:
                        pyautogui.mouseDown(button="left")
                        self._is_dragging = True
                        self._drag_lock_until = now + 0.5
                    wrist = primary_lm[0]
                    wx, wy = self._map_coordinates(wrist.x, wrist.y)
                    
                    # Apply One-Euro filter for smooth drag movement
                    now_time = time.monotonic()
                    wx_smoothed = self.filter_x(wx, now_time)
                    wy_smoothed = self.filter_y(wy, now_time)
                    
                    pyautogui.moveTo(int(wx_smoothed), int(wy_smoothed))
                    gesture = "drag"
                else:
                    gesture = "idle"
            else:
                self._drag_consecutive_frames = 0
                if self._is_dragging and now >= self._drag_lock_until:
                    pyautogui.mouseUp(button="left")
                    self._is_dragging = False
                self.prev_index_y = None

            # Reset scrolling state
            if action != "scroll":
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

        self._broadcast_state(ws_landmarks)
        return frame, self.current_gesture

    def _map_coordinates(self, rx, ry):
        """Map raw 0-1 coordinates to custom calibrated bounding box limits."""
        calib_w = self.calib_x_max - self.calib_x_min
        calib_h = self.calib_y_max - self.calib_y_min
        
        # Avoid division by zero
        if calib_w <= 0: calib_w = 1.0
        if calib_h <= 0: calib_h = 1.0
        
        norm_x = (rx - self.calib_x_min) / calib_w
        norm_y = (ry - self.calib_y_min) / calib_h
        
        norm_x = max(0.0, min(1.0, norm_x))
        norm_y = max(0.0, min(1.0, norm_y))
        
        # Apply scaling sensitivity
        sens_scale = self.sensitivity / 50.0
        
        cx, cy = 0.5, 0.5
        sx = cx + (norm_x - cx) * sens_scale
        sy = cy + (norm_y - cy) * sens_scale
        
        sx = max(0.0, min(1.0, sx))
        sy = max(0.0, min(1.0, sy))
        
        return sx * self.screen_width, sy * self.screen_height

    def _broadcast_state(self, ws_landmarks):
        """Helper to package and broadcast JSON websocket payload."""
        data = {
            "landmarks": ws_landmarks,
            "current_gesture": self.current_gesture,
            "fps": self.fps
        }
        self.broadcast_ws(data)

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
        """Generator function for MJPEG streaming."""
        while self.is_running:
            try:
                with self.frame_lock:
                    if self.current_frame is None:
                        blank_frame = np.zeros((480, 640, 3), dtype=np.uint8)
                        _, buffer = cv2.imencode('.jpg', blank_frame)
                        frame_bytes = buffer.tobytes()
                    else:
                        _, buffer = cv2.imencode('.jpg', self.current_frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                        frame_bytes = buffer.tobytes()
                
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
                
                time.sleep(0.033)  # ~30 FPS
                
            except Exception as e:
                if self.is_running:
                    logger.error(f"Error in camera stream: {e}")
                time.sleep(0.1)
