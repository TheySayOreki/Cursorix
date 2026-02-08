# Gesture Logic – Final Deterministic Implementation

## Summary of Modifications

Gesture detection in **Hand Gesture Mouse Controller** was replaced with a single, deterministic pipeline in `gesture_engine.py`. No architecture, endpoints, or ML changes were made.

---

## File Modified

- **`backend/gesture_api/gesture_engine.py`**

---

## Changes Made

### 1. Utilities (module level)

- **`dist(a, b)`** – Euclidean distance between two landmarks: `math.hypot(a.x - b.x, a.y - b.y)`.
- **`finger_up(lm, tip, pip)`** – Finger extended if tip is above PIP: `lm[tip].y < lm[pip].y`.
- **`finger_states(lm)`** – Dict of extended states for index (8,6), middle (12,10), ring (16,14), pinky (20,18), thumb `lm[4].x > lm[3].x`.
- **`SCREEN_W, SCREEN_H = pyautogui.size()`** – Stored at import; engine uses `self.screen_width` / `self.screen_height` (refreshed in `start()`).

### 2. State in `__init__`

- **`self.prev_x = 0.0`** – Previous smoothed cursor x (screen).
- **`self.prev_y = 0.0`** – Previous smoothed cursor y (screen).
- **`self.last_click = 0.0`** – Last time a click (left or right) was triggered.
- **`self.prev_index_y = None`** – Previous index tip y for scroll delta.
- **`self._is_dragging`** – Whether left button is held for drag.

Removed: old threshold/cursor/scroll state (deadzone, smoothing alpha, gesture_history, etc.).

### 3. Gesture Logic (in `_process_frame`, when hand is present)

Order of checks:

1. **Cursor move** – `fs["index"]` and not middle/ring/pinky. Map index tip to screen; smooth with `x = prev_x*0.7 + x*0.3`, `y = prev_y*0.7 + y*0.3`; clamp to screen; `moveTo(x,y)`. Set `gesture = "cursor"`.
2. **Left click** – `dist(index, thumb) < 0.05`. If `now - last_click > 0.4`: `click()`, `last_click = now`. Set `gesture = "left_click"`.
3. **Right click** – Index and middle extended, ring not. If `now - last_click > 0.4`: `rightClick()`, `last_click = now`. Set `gesture = "right_click"`.
4. **Drag** – No finger extended (closed fist). If not dragging: `mouseDown(left)` and set `_is_dragging`. Move cursor using wrist `lm[0]`. Set `gesture = "drag"`. Else (other finger state): `mouseUp(left)` and clear `_is_dragging`.
5. **Scroll** – If index and middle extended: `dy = index.y - prev_index_y`; if `prev_index_y` is not None, `scroll(int(-dy * 600))`; set `prev_index_y = index.y` and `gesture = "scroll"`. Otherwise clear `prev_index_y`.

Finally: `self.current_gesture = gesture`. When no hand: `current_gesture = "idle"`, `prev_index_y = None`, and if dragging then `mouseUp(left)` and clear `_is_dragging`.

### 4. Cursor Smoothing

- First time in cursor: if `prev_x == 0 and prev_y == 0`, set `prev_x, prev_y = x, y` (raw screen position) to avoid initial jump.
- Then: `x = prev_x*0.7 + x*0.3`, `y = prev_y*0.7 + y*0.3`, update `prev_x`, `prev_y`, clamp and `moveTo`.

### 5. Removed (no longer used)

- `LandmarkIndex`, `landmark_distance`, `is_finger_extended`, `get_finger_states`.
- `_classify_gesture`, `_detect_gesture`, `_control_cursor`, `_control_scroll`, `_control_drag`.
- All previous threshold and smoothing state (e.g. gesture_history, scroll_smoothed, cursor deadzone/damping).

### 6. Unchanged

- **Endpoints** – No changes.
- **Threading** – `_run_loop` unchanged; camera read, flip, `_process_frame`, FPS, frame buffer, and stream generator unchanged.
- **Camera** – Still released in `stop()` with try/except; thread join and lock usage unchanged.
- **Status** – `get_status()` still returns `current_gesture`, so frontend status updates work as before.
- **Stream** – `get_camera_stream()` unchanged; frame drawing and gesture label use `self.current_gesture`.

---

## Verification Checklist

1. **Gestures** – Cursor (index only), left click (thumb–index &lt; 0.05), right click (index+middle, debounce 0.4 s), drag (fist, mouseDown/mouseUp), scroll (index+middle, delta Y × 600).
2. **Threads** – No new threads; same daemon loop and join in `stop()`.
3. **Camera** – `stop()` still releases camera and clears frame buffer.
4. **Frontend** – `current_gesture` still set and returned by `get_status()`; labels and stream unchanged.
5. **Stability** – Single path per frame; no extra ML or heavy deps; logic is deterministic and demo-ready.

---

## How to Run

1. Backend: `cd backend && python manage.py runserver`
2. Frontend: `cd frontend && npm run dev`
3. Open app → Dashboard → Master Control ON → use the five gestures as above.
