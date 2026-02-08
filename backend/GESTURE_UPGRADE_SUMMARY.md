# Gesture Recognition Upgrade – Summary

## Files updated

- **`backend/gesture_api/gesture_engine.py`** – Only file modified. No new files, no API or project structure changes.

---

## Functions added

| Function | Description |
|----------|-------------|
| **`landmark_distance(p1, p2)`** | Euclidean distance between two landmarks (normalized 0–1). |
| **`is_finger_extended(landmarks, finger)`** | Returns whether a finger is extended using tip vs PIP comparison. `finger`: `'index'`, `'middle'`, `'ring'`, `'pinky'`, `'thumb'`. |
| **`get_finger_states(landmarks)`** | Returns a dict of extended states for all five fingers. |
| **`_classify_gesture(self, landmarks, width, height)`** | Classifies into exactly one of: `cursor`, `left_click`, `right_click`, `drag`, `scroll`, `idle`. Uses finger states, thumb–index distance, and debounce. |

---

## Gesture detection strategy

1. **Cursor move**  
   - **Condition:** Index extended, middle/ring/pinky folded (thumb ignored).  
   - **Logic:** Finger state via tip vs PIP; index tip mapped to screen with exponential smoothing, moving average, deadzone, and damping; sensitivity applied.

2. **Left click**  
   - **Condition:** Thumb tip close to index tip.  
   - **Logic:** Euclidean distance between thumb tip (4) and index tip (8); if below threshold → trigger click; debounce ~300 ms to prevent repeated firing.

3. **Right click**  
   - **Condition:** Index and middle extended, ring and pinky folded.  
   - **Logic:** Same finger-state checks; when two-finger gesture has no vertical motion, trigger single right click with debounce; after trigger, return `idle` until gesture changes to avoid repeat.

4. **Drag / hold**  
   - **Condition:** Closed fist (no fingers extended).  
   - **Logic:** Mouse down when detected; cursor moved using wrist landmark; mouse up when gesture ends (hand lost or other gesture).

5. **Scroll**  
   - **Condition:** Index and middle extended, others folded.  
   - **Logic:** Vertical motion of index–middle midpoint; scroll amount proportional to Y-delta; smoothed with `scroll_smooth_factor`; if motion above threshold → scroll; otherwise treated as stable two-finger (right click path).

**Temporal smoothing:** Majority vote over the last 4 classified gestures before returning a stable label.  
**Logging:** `logger.debug` for each classified gesture; `logger.info` when the stable gesture changes.

---

## Threshold values used (configurable on engine)

| Parameter | Default | Purpose |
|-----------|---------|---------|
| **`left_click_distance_threshold`** | `0.08` | Max thumb–index distance (normalized) to trigger left click. |
| **`debounce_seconds`** | `0.30` | Min interval (s) between left/right click triggers (~300 ms). |
| **`cursor_deadzone`** | `0.002` | Min normalized movement to register (reduces jitter). |
| **`cursor_smoothing_alpha`** | `0.35` | Exponential smoothing (0 = full smooth, 1 = no smooth). |
| **`cursor_damping`** | `0.75` | Frame-to-frame damping multiplier for cursor delta. |
| **`scroll_gain`** | `80.0` | Scale factor from Y-delta to scroll amount. |
| **`scroll_smooth_factor`** | `0.4` | Smoothing for scroll output. |
| **Scroll motion threshold** | `0.008` | Min abs(mid_y delta) to treat as scroll (hardcoded in `_classify_gesture`). |

---

## Cursor stability (implemented)

- **Exponential smoothing:** Index tip position smoothed with `cursor_smoothing_alpha` before use.  
- **Moving average:** Last 5 smoothed positions averaged for final cursor target.  
- **Deadzone:** Deltas with magnitude below `cursor_deadzone` are zeroed.  
- **Frame-to-frame damping:** Cursor delta multiplied by `cursor_damping` before applying to mouse position.  
- **Sensitivity:** All cursor movement scaled by `sensitivity / 50.0`.

---

## Landmark usage (MediaPipe 21 points)

- **Wrist:** 0 – used for drag cursor position.  
- **Thumb:** 2 (IP), 4 (tip) – thumb–index distance and thumb extended.  
- **Index:** 6 (PIP), 8 (tip) – cursor position, scroll midpoint, finger state.  
- **Middle:** 10 (PIP), 12 (tip) – scroll midpoint, finger state.  
- **Ring:** 14 (PIP), 16 (tip) – finger state.  
- **Pinky:** 18 (PIP), 20 (tip) – finger state.

---

## Constraints respected

- No new ML models or heavy dependencies.  
- No project structure or API contract changes.  
- Only `gesture_engine.py` modified; suitable for stable real-time academic demo.
