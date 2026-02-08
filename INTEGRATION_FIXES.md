# Integration Fixes – Hand Gesture Mouse Controller

## 1. Summary of fixes

### CORS (Django)
- **CorsMiddleware** is now the **first** middleware so CORS headers are applied to all responses (including streaming).
- **CORS_ALLOW_ALL_ORIGINS = True** so any frontend origin (e.g. Vite on 5173, 5174) is allowed without editing a list.
- Removed duplicate/origin-list config; added **CORS_ALLOW_HEADERS** for common headers.
- **corsheaders** remained in **INSTALLED_APPS**; **django-cors-headers** is already in `requirements.txt`.

### Backend stability
- **update_sensitivity**: Handles empty body with `request.body or b'{}'` to avoid `JSONDecodeError`.
- **camera_stream**: Sets **Cache-Control** and **Pragma** so the MJPEG stream is not cached; boundary remains `frame` to match the multipart payload.
- **Gesture engine**
  - **stop()**: Releases camera in a try/except, clears **current_frame** under **frame_lock**, sets **thread = None** after join, clears **gesture_history**; join is done outside the lock to avoid deadlock.
  - **_run_loop**: Checks **camera is not None** before **read()** to avoid errors after stop.
  - **get_camera_stream()**: Loop condition is **while self.is_running** so the generator exits when tracking is stopped and does not run forever.

### Frontend integration
- **Dashboard**
  - **parseJsonSafe()** used for all API responses so non-JSON or empty bodies do not throw.
  - **Status polling**: Errors caught; after 2 consecutive failures **backendOffline** is set and a banner is shown; no unhandled rejections.
  - **Master toggle**: **isToggling** prevents double submit; errors show an alert and set **backendOffline**; **finally** clears **isToggling**.
  - **Sensitivity**: Uses **parseJsonSafe**; errors are non-blocking (status poll can refresh state).
- **MasterControl**: **disabled** prop disables the switch and shows “Connecting…” while the request is in progress.
- **WebcamPreview**: **streamError** state shows “Stream unavailable” and “Turn off and on Master Control to retry” instead of a broken image; **key** on `<img>` forces remount when **isActive** toggles; **streamError** is cleared when **isActive** becomes false.

---

## 2. Files modified

| File | Changes |
|------|--------|
| **backend/gesture_controller/settings.py** | CorsMiddleware first in MIDDLEWARE; CORS_ALLOW_ALL_ORIGINS = True; CORS_ALLOW_HEADERS; removed CORS_ALLOWED_ORIGINS. |
| **backend/gesture_api/views.py** | update_sensitivity: body = request.body or b'{}'; camera_stream: Cache-Control and Pragma headers. |
| **backend/gesture_api/gesture_engine.py** | stop(): safe camera release, clear frame/history, thread=None, join outside lock; _run_loop: camera None check; get_camera_stream: while self.is_running. |
| **frontend/src/app/pages/Dashboard.tsx** | parseJsonSafe; backendOffline + banner; isToggling; safe status/sensitivity/master handling; useCallback for handlers. |
| **frontend/src/app/components/MasterControl.tsx** | disabled prop; “Connecting…” when disabled. |
| **frontend/src/app/components/WebcamPreview.tsx** | streamError state; fallback UI; key on img; reset streamError when inactive. |

---

## 3. Remaining manual steps

1. **Install backend deps (if not already)**  
   `cd backend && pip install -r requirements.txt`

2. **Restart Django** after any backend change (CORS/config/views/engine).

3. **Restart Vite** after any frontend change (or rely on HMR).

4. **Camera**: Ensure no other app is using the webcam; if needed, change camera index in `gesture_engine.py` (e.g. `cv2.VideoCapture(1)`).

5. **Ports**: Frontend must call the same host/port as the backend (default `http://localhost:8000/api`). If the backend runs on another port, set `API_BASE_URL` in `Dashboard.tsx` and `WebcamPreview.tsx` (or use a shared env/config).

---

## 4. Commands to restart the system

**Backend (Django)**  
From project root:
```bash
cd backend
python manage.py runserver
```
Runs at **http://localhost:8000**.

**Frontend (Vite)**  
From project root:
```bash
cd frontend
npm run dev
```
Opens at **http://localhost:5173** (or next free port, e.g. 5174).

**Quick test**
1. Open the frontend URL in the browser.
2. Go to Dashboard (e.g. “Continue as guest” or Login).
3. Turn **Master Control** ON → backend should start tracking; camera feed and status should update.
4. If the backend is stopped, the amber “Backend unavailable” banner should appear and the UI should not crash.
