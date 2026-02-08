# Hand Gesture Mouse Controller

A desktop web application that allows you to control your computer mouse using hand gestures detected via webcam.

## Project Structure

```
handprjbhai/
├── backend/              # Django backend API
│   ├── gesture_controller/  # Django project settings
│   ├── gesture_api/        # Main API app with gesture engine
│   ├── manage.py          # Django management script
│   ├── requirements.txt   # Python dependencies
│   └── README.md          # Backend documentation
├── frontend/              # React frontend UI
│   ├── src/
│   │   └── app/
│   │       ├── components/  # UI components
│   │       └── pages/       # Page components
│   └── package.json
└── README.md             # This file
```

## Features

- **Real-time Gesture Detection**: Uses MediaPipe for accurate hand tracking
- **Mouse Control**: Cursor movement, clicks, scrolling, and dragging
- **Live Camera Feed**: MJPEG stream of webcam with gesture overlay
- **Sensitivity Adjustment**: Adjustable cursor movement sensitivity (10-100%)
- **System Status**: Real-time FPS, camera status, and gesture tracking health
- **RESTful API**: Clean API endpoints for all control functions

## Technology Stack

### Backend
- **Django 5.0**: Web framework for API endpoints
- **OpenCV**: Camera capture and image processing
- **MediaPipe**: Hand landmark detection
- **PyAutoGUI**: Cross-platform mouse control
- **NumPy**: Numerical operations

### Frontend
- **React**: UI framework
- **TypeScript**: Type-safe JavaScript
- **Vite**: Build tool and dev server
- **Tailwind CSS**: Styling
- **Radix UI**: Component library

## Quick Start

### Backend Setup

1. **Navigate to backend directory**:
```bash
cd backend
```

2. **Create and activate virtual environment**:
```bash
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate
```

3. **Install dependencies**:
```bash
pip install -r requirements.txt
```

4. **Start Django server**:
```bash
python manage.py runserver
```

Backend will run on `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory**:
```bash
cd frontend
```

2. **Install dependencies**:
```bash
npm install
# or
pnpm install
```

3. **Start development server**:
```bash
npm run dev
# or
pnpm dev
```

Frontend will run on `http://localhost:5173` (or similar)

### Using the Application

1. Open the frontend URL in your browser
2. Navigate to the Dashboard page
3. Click the Master Control toggle to start gesture tracking
4. Position your hand in front of the camera
5. Use gestures to control your mouse (see Gesture Guide below)

## Gesture Controls

| Gesture | Description | Action |
|---------|-------------|--------|
| **Point** | Index finger extended, others closed | Move cursor |
| **Two Fingers** | Index and middle fingers extended | Scroll up/down |
| **Open Hand** | All fingers extended | Drag and drop |
| **Middle Finger** | Only middle finger extended | Left click |
| **Fist** | Ring and pinky extended, others closed | Right click |

## API Endpoints

### Control Endpoints

- `POST /api/control/start/` - Start gesture tracking
- `POST /api/control/stop/` - Stop gesture tracking

### Status Endpoints

- `GET /api/status/` - Get system status (FPS, camera state, current gesture)

### Configuration Endpoints

- `POST /api/sensitivity/` - Update sensitivity (body: `{"sensitivity": 50}`)

### Streaming Endpoints

- `GET /api/camera/stream/` - MJPEG camera feed stream

## Development

### Backend Development

- API endpoints are in `backend/gesture_api/views.py`
- Gesture engine logic is in `backend/gesture_api/gesture_engine.py`
- URL routing is in `backend/gesture_api/urls.py`

### Frontend Development

- Main dashboard is in `frontend/src/app/pages/Dashboard.tsx`
- Components are in `frontend/src/app/components/`
- API integration is handled in Dashboard component

## Troubleshooting

### Camera Not Opening
- Ensure no other application is using the camera
- Check camera permissions in system settings
- Try changing camera index in `gesture_api/gesture_engine.py`

### Gestures Not Detected
- Ensure good lighting conditions
- Keep hand clearly visible in camera frame
- Check camera stream shows hand landmarks (green lines)

### CORS Errors
- Ensure Django CORS settings include your frontend URL
- Check `gesture_controller/settings.py` for `CORS_ALLOWED_ORIGINS`

### Performance Issues
- Lower camera resolution in gesture engine
- Reduce FPS target
- Close other resource-intensive applications

## Project Notes

- **No Authentication**: This is a college-level project. Login/Signup routes are frontend-only and simply navigate to dashboard.
- **Local Development**: Designed for local use. Not configured for production deployment.
- **Single User**: Assumes single user per instance (no user database).

## License

This is a college-level project for educational purposes.

## Contributing

This is an academic project. For questions or issues, please refer to the project documentation or contact the development team.
