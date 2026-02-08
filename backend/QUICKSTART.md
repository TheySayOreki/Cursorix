# Quick Start Guide

## Prerequisites

- Python 3.8+
- Webcam/camera
- pip (Python package manager)

## Setup Steps

1. **Navigate to backend directory**:
```bash
cd backend
```

2. **Create virtual environment** (recommended):
```bash
python -m venv venv
```

3. **Activate virtual environment**:
   - **Windows**: `venv\Scripts\activate`
   - **macOS/Linux**: `source venv/bin/activate`

4. **Install dependencies**:
```bash
pip install -r requirements.txt
```

5. **Start Django server**:
```bash
python manage.py runserver
```

The backend API will be available at `http://localhost:8000`

## Testing the API

### Start Tracking
```bash
curl -X POST http://localhost:8000/api/control/start/
```

### Get Status
```bash
curl http://localhost:8000/api/status/
```

### Update Sensitivity
```bash
curl -X POST http://localhost:8000/api/sensitivity/ \
  -H "Content-Type: application/json" \
  -d '{"sensitivity": 75}'
```

### Stop Tracking
```bash
curl -X POST http://localhost:8000/api/control/stop/
```

### View Camera Stream
Open in browser: `http://localhost:8000/api/camera/stream/`

## Frontend Integration

1. **Start the frontend** (in a separate terminal):
```bash
cd frontend
npm install  # or pnpm install
npm run dev  # or pnpm dev
```

2. **Open the frontend** in your browser (usually `http://localhost:5173`)

3. **Navigate to Dashboard** and click the Master Control toggle to start tracking

## Troubleshooting

### Camera Issues
- Make sure no other application is using the camera
- Check camera permissions in system settings
- Try changing camera index in `gesture_api/gesture_engine.py` (line ~60): `cv2.VideoCapture(1)` instead of `cv2.VideoCapture(0)`

### Port Already in Use
- Change Django port: `python manage.py runserver 8001`
- Update frontend API_BASE_URL accordingly

### Import Errors
- Make sure virtual environment is activated
- Reinstall dependencies: `pip install -r requirements.txt --force-reinstall`

### Gestures Not Working
- Ensure good lighting
- Keep hand clearly visible in camera frame
- Check camera stream shows hand landmarks (green lines)

## Gesture Reference

- **Point (Index finger only)**: Move cursor
- **Two fingers (Index + Middle)**: Scroll
- **Open hand (All fingers)**: Drag
- **Middle finger only**: Left click
- **Fist (Ring + Pinky)**: Right click
