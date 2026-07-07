# Hand Gesture Mouse Controller [Cursorix]

## Overview

This project implements a desktop web application that controls the system mouse via hand gestures. A webcam captures the user's hand; a backend processes video with MediaPipe for landmark detection, filters movements dynamically, and maps gestures to mouse actions (movement, clicks, scroll, drag). A React frontend provides the control interface, live camera feed with real-time skeleton overlay, calibration modal, custom gesture mapper, and system status display.

The application is built for local desktop control and features a full-stack database profile synchronization for persistent configuration storage.

---

## Features

- **Butter-Smooth Cursor Tracking:** Implements a dynamic **One-Euro Filter** for tracking coordinates. It automatically applies high-smoothing at low speeds (eliminating hand tremors for precise clicks) and zero-latency tracking at high speeds.
- **Real-time WebSockets Skeletal Overlay:** Connects to a standalone background WebSocket server (port 8001) in Django that streams 21 hand landmarks in sub-milliseconds, drawing a neon tracking skeleton directly on the camera viewport.
- **Interactive Bounds Calibration:** A guided calibration wizard to set comfortable top-left and bottom-right hand boundaries, scaling cursor mapping precisely to your arm reach.
- **Custom Gesture Mapper:** Let users bind physical hand gestures to virtual system commands (Left Click, Right Click, Scroll, Drag, Cursor, or Disable) directly from the interface.
- **Persistent Profiles & Session Auth:** Full-stack Django database integration to register accounts, login, and save calibration and mappings data securely.
- **Live System Status:** Visual dashboards showing tracking FPS, camera connection, current gesture log, and sensitivity.

---

## Tech Stack

- **Backend:** Django 5, SQLite, OpenCV, MediaPipe, PyAutoGUI, NumPy, websockets
- **Frontend:** React 18, TypeScript, Vite 6, React Router 7, Tailwind CSS 4, Radix UI, Lucide React

---

## Architecture

- **Backend (Django):** Runs the gesture engine in a separate daemon thread. It processes alternate camera frames using MediaPipe, calculates cursor moves, and fires mouse clicks via PyAutoGUI. It hosts a standalone async WebSocket server on port 8001 to broadcast coordinates, and serves the standard camera MJPEG stream.
- **Frontend (React):** Single-page application with routes for login, signup, profile, and dashboard. Connects to Django REST views to manage user accounts and sync custom configurations. Uses HTML5 Canvas overlays to draw tracking paths and skeletons.

---

## Installation

### Backend

1. Navigate to the backend directory and create a virtual environment:
   ```bash
   cd backend
   python -m venv venv
   ```
2. Activate the virtual environment:
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run migrations to initialize the SQLite database:
   ```bash
   python manage.py migrate
   ```

### Frontend

1. Install dependencies from the repository root directory:
   ```bash
   npm install
   ```

---

## Run Instructions

1. **Start the backend** (from `backend/` with venv activated):
   ```bash
   python manage.py runserver
   ```
   Backend REST APIs will be available at `http://localhost:8000`.

2. **Start the frontend** (from the repository root directory):
   ```bash
   npm run dev
   ```
   Frontend will run at `http://localhost:5173`.

3. Open the browser, register an account (or log in) to load your custom settings, and enable **Master Control** to begin.


---

## Folder Structure

```
Cursorix/
├── backend/                  # Django project, app views, and gesture_engine
│   ├── gesture_controller/
│   ├── gesture_api/
│   ├── manage.py
│   └── requirements.txt
├── src/                      # React components, pages, routes, and styles
│   ├── app/
│   │   ├── components/       # Canvas visualizer, calibration, custom mapping
│   │   └── pages/            # Login, Signup, Dashboard, Profile
│   ├── main.tsx
│   └── styles/
├── index.html                # Vite entry template
├── package.json              # NPM dependencies config
├── vite.config.ts            # Vite bundler configurations
└── README.md                 # Documentation
```

---

## Default Gesture Mapping

| Physical Hand State | Description | Mapped Action |
|---------------------|-------------|---------------|
| Point | Index finger extended | Cursor Movement |
| Pinch | Index and thumb tips touch | Left Click |
| Two fingers | Index and middle extended | Right Click |
| Open hand | All fingers extended | Scroll View |
| Fist | Closed fist | Drag & Move |

---

## API Summary

- `POST /api/auth/signup/` — Register a new profile  
- `POST /api/auth/login/` — Start user session  
- `POST /api/auth/logout/` — End session  
- `GET /api/auth/me/` — Check session validation  
- `GET /api/config/` — Retrieve user sensitivity, bounds, and gesture mappings  
- `POST /api/config/save/` — Persist custom sensitivity and mappings  
- `POST /api/config/calibrate/` — Persist workspace bounds coordinates  
- `POST /api/control/start/` — Launch gesture engine thread and WebSocket broadcast  
- `POST /api/control/stop/` — Terminate gesture engine thread  
- `GET /api/camera/stream/` — MJPEG camera video feed  

---

## Troubleshooting

- **Camera not opening:** Verify that other applications (like Zoom or Teams) are not using the camera. Camera index defaults to `0` and can be configured in `gesture_engine.py` (e.g. `cv2.VideoCapture(1)`).
- **CORS block:** Ensure that `gesture_controller/settings.py` includes your frontend port (e.g. `http://localhost:5173`) in allowed origins (currently set to `CORS_ALLOW_ALL_ORIGINS = True` for easy local setup).
