# Implementation Details

## Architecture Overview

The backend is built using Django REST API architecture with a background thread for gesture processing.

### Components

1. **Django Project** (`gesture_controller/`)
   - Settings and configuration
   - URL routing
   - CORS configuration for frontend integration

2. **API App** (`gesture_api/`)
   - REST endpoints for control and status
   - Gesture engine module
   - Camera streaming

3. **Gesture Engine** (`gesture_api/gesture_engine.py`)
   - OpenCV camera capture
   - MediaPipe hand detection
   - PyAutoGUI mouse control
   - Background thread processing

## Threading Model

The gesture engine runs in a separate daemon thread to avoid blocking the Django server:

```
Main Thread (Django)
  └── API Requests
      ├── Start/Stop Tracking
      ├── Get Status
      └── Update Sensitivity

Background Thread (Gesture Engine)
  └── Continuous Loop
      ├── Capture Frame
      ├── Process with MediaPipe
      ├── Detect Gesture
      ├── Control Mouse
      └── Update Status
```

## Gesture Detection Algorithm

### Hand Landmark Detection
MediaPipe provides 21 hand landmarks:
- Wrist (0)
- Thumb (1-4)
- Index finger (5-8)
- Middle finger (9-12)
- Ring finger (13-16)
- Pinky (17-20)

### Gesture Classification

1. **Finger Extension Detection**:
   - Compare tip Y-coordinate with PIP (Proximal Interphalangeal) joint Y-coordinate
   - If tip.y < pip.y, finger is extended (upward)

2. **Gesture Rules**:
   - **Cursor**: Only index finger extended
   - **Scroll**: Index + middle fingers extended
   - **Drag**: All fingers extended
   - **Left Click**: Only middle finger extended
   - **Right Click**: Ring + pinky extended, others closed

3. **Stability Filter**:
   - Uses majority vote from last 3-4 frames
   - Reduces false positives from hand transitions

## Mouse Control Implementation

### Cursor Movement
- Maps camera frame coordinates to screen coordinates
- Uses relative movement based on previous position
- Applies sensitivity multiplier (10-100% → 0.2-2.0x)

### Click Detection
- Detects gesture, performs click, returns to cursor mode
- Uses PyAutoGUI's `click()` and `rightClick()` methods

### Scrolling
- Calculates vertical distance between index and middle fingers
- Scrolls proportionally to finger separation
- Direction based on which finger is higher

### Dragging
- Maintains mouse button down state
- Moves cursor while dragging
- Releases button when gesture changes

## Camera Streaming

### MJPEG Format
- Multipart HTTP response
- Each frame encoded as JPEG
- Continuous stream with frame boundaries
- ~30 FPS target

### Frame Buffer
- Current frame stored in thread-safe buffer
- Locked access for stream generator
- Blank frame sent if no frame available

## Status Tracking

### Metrics Collected
- **FPS**: Calculated from last 30 frame times
- **Camera State**: Boolean from OpenCV capture status
- **Current Gesture**: Latest detected gesture
- **Tracking Health**: "good" (>20 FPS), "poor" (>0 FPS), "inactive" (0 FPS)

### Thread Safety
- All status updates use threading locks
- Atomic updates prevent race conditions
- Safe concurrent access from API and engine thread

## Error Handling

### Camera Errors
- Graceful fallback if camera fails to open
- Proper resource cleanup on errors
- Thread-safe shutdown

### Gesture Detection Errors
- Continues processing on frame errors
- Logs errors without crashing
- Returns to idle state on detection failure

### API Errors
- JSON validation errors handled
- Returns appropriate HTTP status codes
- Error messages in response body

## Performance Considerations

### Frame Processing
- Target: ~30 FPS (33ms per frame)
- Actual processing time tracked
- Sleep to maintain target FPS

### Memory Management
- Fixed-size deque for gesture history
- Frame buffer cleared on stop
- MediaPipe model reused (not recreated)

### Resource Cleanup
- Camera released on stop
- Thread joined with timeout
- Proper cleanup in exception handlers

## API Design

### RESTful Endpoints
- `/api/control/start/` - POST (idempotent)
- `/api/control/stop/` - POST (idempotent)
- `/api/status/` - GET (cacheable)
- `/api/sensitivity/` - POST (state change)
- `/api/camera/stream/` - GET (streaming)

### Response Format
```json
{
  "success": true/false,
  "message": "Human-readable message",
  "data": { ... }
}
```

### CORS Configuration
- Allows frontend origin (localhost:5173)
- Supports credentials
- All HTTP methods allowed

## Security Considerations

### Development Only
- DEBUG = True
- Insecure secret key
- CORS allows localhost only
- No authentication required

### Production Notes
- Should disable DEBUG
- Use secure secret key
- Restrict CORS origins
- Add rate limiting
- Implement authentication if needed

## Testing Recommendations

### Unit Tests
- Gesture detection logic
- Coordinate mapping
- Sensitivity calculations

### Integration Tests
- API endpoint responses
- Thread lifecycle
- Camera resource management

### Manual Testing
- Gesture recognition accuracy
- Mouse control responsiveness
- Camera stream stability
- Error recovery

## Future Enhancements

### Possible Improvements
1. **Multi-hand support**: Detect and use both hands
2. **Gesture customization**: User-defined gesture mappings
3. **Calibration**: User-specific sensitivity calibration
4. **Gesture history**: Log and replay gestures
5. **Performance metrics**: Detailed FPS and latency tracking
6. **WebSocket streaming**: Lower latency than MJPEG
7. **Handedness detection**: Auto-detect left/right hand

### Optimization Opportunities
1. **Frame skipping**: Process every Nth frame for lower CPU
2. **Resolution scaling**: Lower resolution for faster processing
3. **Gesture caching**: Cache common gesture patterns
4. **Async processing**: Use async Django views

## Dependencies

### Core
- Django: Web framework
- OpenCV: Camera and image processing
- MediaPipe: Hand detection
- PyAutoGUI: Mouse control
- NumPy: Numerical operations

### Development
- django-cors-headers: CORS support
- Pillow: Image processing support

## Known Limitations

1. **Single hand only**: MediaPipe configured for one hand
2. **Fixed gestures**: Gesture patterns are hardcoded
3. **No calibration**: Sensitivity is global, not per-user
4. **MJPEG latency**: Higher latency than WebSocket
5. **Windows focus**: PyAutoGUI requires window focus
6. **Camera index**: Fixed to camera 0 (first camera)
