# Hand Gesture Mouse Controller - Backend

Django backend for the Hand Gesture Mouse Controller desktop web application.

## Features

- **Gesture Detection**: Real-time hand gesture recognition using MediaPipe
- **Mouse Control**: Cursor movement, clicks, scrolling, and dragging via PyAutoGUI
- **Camera Streaming**: Live webcam feed via MJPEG stream
- **REST API**: Control endpoints for starting/stopping tracking and adjusting sensitivity
- **System Status**: Real-time FPS, camera status, and gesture tracking information

## Requirements

- Python 3.8 or higher
- Webcam/camera device
- Windows/macOS/Linux (PyAutoGUI compatible)

## Installation

1. **Create a virtual environment** (recommended):
```bash
python -m venv venv
```

2. **Activate the virtual environment**:
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`

3. **Install dependencies**:
```bash
pip install -r requirements.txt
```

## Running the Backend

1. **Navigate to the backend directory**:
```bash
cd backend
```

2. **Run migrations** (not required for this project, but Django may need it):
```bash
python manage.py migrate
```

3. **Start the development server**:
```bash
python manage.py runserver
```

The backend will be available at `http://localhost:8000`

## API Endpoints

### Start Tracking
- **POST** `/api/control/start/`
- Starts gesture tracking and camera feed
- Returns: `{ "success": true, "message": "Gesture tracking started" }`

### Stop Tracking
- **POST** `/api/control/stop/`
- Stops gesture tracking and releases camera
- Returns: `{ "success": true, "message": "Gesture tracking stopped" }`

### Get Status
- **GET** `/api/status/`
- Returns current system status:
```json
{
  "success": true,
  "is_active": true,
  "fps": 30,
  "camera_connected": true,
  "current_gesture": "cursor",
  "sensitivity": 50,
  "tracking_health": "good"
}
```

### Update Sensitivity
- **POST** `/api/sensitivity/`
- Body: `{ "sensitivity": 50 }` (10-100)
- Updates cursor movement sensitivity
- Returns: `{ "success": true, "message": "Sensitivity updated to 50%", "sensitivity": 50 }`

### Camera Stream
- **GET** `/api/camera/stream/`
- Returns MJPEG stream of camera feed
- Use in `<img>` tag: `<img src="http://localhost:8000/api/camera/stream/" />`

## Gesture Controls

The system recognizes the following gestures:

- **Cursor Movement**: Point with index finger
- **Left Click**: Extend middle finger only
- **Right Click**: Fist with ring and pinky extended
- **Scroll**: Extend index and middle fingers together
- **Drag**: Extend all fingers (open hand)

## Frontend Integration

The frontend should connect to the backend API endpoints. Example fetch calls:

```javascript
// Start tracking
fetch('http://localhost:8000/api/control/start/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
})

// Stop tracking
fetch('http://localhost:8000/api/control/stop/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
})

// Get status
fetch('http://localhost:8000/api/status/')
  .then(res => res.json())

// Update sensitivity
fetch('http://localhost:8000/api/sensitivity/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ sensitivity: 75 })
})

// Camera stream (use in img tag)
<img src="http://localhost:8000/api/camera/stream/" />
```

## Troubleshooting

### Camera not opening
- Ensure no other application is using the camera
- Check camera permissions on your system
- Try changing camera index in `gesture_engine.py` (change `cv2.VideoCapture(0)` to `cv2.VideoCapture(1)`)

### Gestures not detected
- Ensure good lighting conditions
- Keep hand clearly visible in camera frame
- Check that MediaPipe is detecting hands (landmarks should be visible in camera stream)

### Performance issues
- Lower camera resolution in `gesture_engine.py`
- Reduce FPS target
- Close other resource-intensive applications

## Development Notes

- The gesture engine runs in a background thread to avoid blocking the Django server
- Camera resources are properly released when tracking stops
- FPS is calculated over the last 30 frames for smooth reporting
- Gesture detection uses MediaPipe's hand landmark model
- Mouse control uses PyAutoGUI for cross-platform compatibility

## License

This is a college-level project for educational purposes.
