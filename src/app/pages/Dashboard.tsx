import { useState, useEffect, useCallback } from "react";
import { Navbar } from "../components/Navbar";
import { MasterControl } from "../components/MasterControl";
import { WebcamPreview } from "../components/WebcamPreview";
import { GestureDetection } from "../components/GestureDetection";
import { SensitivityControl } from "../components/SensitivityControl";
import { GestureGuide } from "../components/GestureGuide";
import { SystemStatus } from "../components/SystemStatus";
import { CalibrationModal } from "../components/CalibrationModal";
import { GestureCustomizer } from "../components/GestureCustomizer";
import { Button } from "../components/ui/button";
import { Target, ShieldAlert } from "lucide-react";

const API_BASE_URL = "http://localhost:8000/api";

function parseJsonSafe<T>(response: Response): Promise<T | null> {
  return response.text().then((text) => {
    if (!text.trim()) return null;
    try {
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  });
}

export function Dashboard() {
  const [systemActive, setSystemActive] = useState(false);
  const [sensitivity, setSensitivity] = useState(50);
  const [currentGesture, setCurrentGesture] = useState("idle");
  const [fps, setFps] = useState(0);
  const [cameraConnected, setCameraConnected] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [backendOffline, setBackendOffline] = useState(false);
  
  // Authentication & Configuration states
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<{ username: string; email: string } | null>(null);
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);

  // Check auth session on load
  const checkAuth = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me/`);
      const data = await parseJsonSafe<{ authenticated: boolean; user?: { username: string; email: string } }>(response);
      if (data && data.authenticated && data.user) {
        setAuthenticated(true);
        setUser(data.user);
        // Fetch saved user configurations
        const configResp = await fetch(`${API_BASE_URL}/config/`);
        const configData = await configResp.json();
        if (configData.success) {
          setSensitivity(configData.sensitivity);
        }
      } else {
        setAuthenticated(false);
        setUser(null);
      }
    } catch {
      setBackendOffline(true);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Poll status when active
  useEffect(() => {
    if (!systemActive) {
      setFps(0);
      setCameraConnected(false);
      setCurrentGesture("idle");
      return;
    }

    let failedPolls = 0;
    const statusInterval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/status/`);
        const data = await parseJsonSafe<{ 
          success?: boolean; 
          fps?: number; 
          camera_connected?: boolean; 
          current_gesture?: string; 
          sensitivity?: number;
        }>(response);
        if (data && data.success !== false) {
          setBackendOffline(false);
          failedPolls = 0;
          setFps(data.fps ?? 0);
          setCameraConnected(data.camera_connected ?? false);
          
          if (data.current_gesture) {
            setCurrentGesture(data.current_gesture);
          }
          if (typeof data.sensitivity === "number") setSensitivity(data.sensitivity);
        } else if (!response.ok) {
          failedPolls += 1;
          if (failedPolls >= 2) setBackendOffline(true);
        }
      } catch {
        failedPolls += 1;
        if (failedPolls >= 2) setBackendOffline(true);
      }
    }, 500);

    return () => clearInterval(statusInterval);
  }, [systemActive]);

  const handleMasterToggle = useCallback(async (enabled: boolean) => {
    if (isToggling) return;
    setIsToggling(true);
    setBackendOffline(false);
    try {
      const endpoint = enabled ? "start" : "stop";
      const response = await fetch(`${API_BASE_URL}/control/${endpoint}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await parseJsonSafe<{ success?: boolean; message?: string }>(response);
      if (data?.success) {
        setSystemActive(enabled);
        if (!enabled) {
          setCurrentGesture("idle");
          setFps(0);
          setCameraConnected(false);
        }
      } else {
        const msg = data?.message || (response.ok ? "Unknown error" : `Request failed (${response.status})`);
        alert(msg);
      }
    } catch {
      setBackendOffline(true);
      alert("Cannot reach backend. Make sure the Django server is running at " + API_BASE_URL.replace("/api", ""));
    } finally {
      setIsToggling(false);
    }
  }, [isToggling]);

  const handleSensitivityChange = useCallback(async (value: number[]) => {
    const newSensitivity = value[0];
    setSensitivity(newSensitivity);
    
    try {
      const endpoint = authenticated ? "config/save/" : "sensitivity/";
      const bodyPayload = { sensitivity: newSensitivity };
      const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });
      await parseJsonSafe(response);
    } catch {
      // Non-blocking
    }
  }, [authenticated]);

  const handleCalibrationComplete = () => {
    checkAuth();
  };

  const handleWsGestureUpdate = (gesture: string) => {
    if (gesture && gesture !== "idle") {
      setCurrentGesture(gesture);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <Navbar isTracking={systemActive} />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900 mb-2">Command Dashboard</h1>
            <p className="text-gray-600">
              {authenticated ? (
                <span>Welcome back, **{user?.username}**! Your configuration settings are loaded.</span>
              ) : (
                <span>A modern control environment built on responsive gesture recognition. Log in to save custom profiles.</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => setIsCalibrationOpen(true)}
              variant="outline"
              className="bg-white border-gray-200 hover:bg-gray-50"
            >
              <Target className="w-4 h-4 mr-2 text-blue-600" />
              Configure Bounds
            </Button>
          </div>
        </div>

        {backendOffline && (
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-600" />
            <span>
              Backend unavailable. Start Django at <code className="bg-amber-100 px-1 rounded">python manage.py runserver</code> in the backend folder.
            </span>
          </div>
        )}

        {/* Master Control */}
        <div className="mb-8">
          <MasterControl
            isActive={systemActive}
            onToggle={handleMasterToggle}
            disabled={isToggling}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Left Column - Live Camera Feed with visual overlay */}
          <div className="lg:col-span-2">
            <WebcamPreview 
              isActive={systemActive} 
              onGestureDetected={handleWsGestureUpdate}
            />
          </div>

          {/* Right Column - Custom Gesture mapper */}
          <div>
            <GestureCustomizer 
              authenticated={authenticated}
              onMappingsChanged={checkAuth}
            />
          </div>
        </div>

        {/* Secondary Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Gesture Detection */}
          <div>
            <GestureDetection
              isActive={systemActive}
              currentGesture={currentGesture}
            />
          </div>

          {/* Sensitivity Control */}
          <div>
            <SensitivityControl
              sensitivity={sensitivity}
              onSensitivityChange={handleSensitivityChange}
              disabled={!systemActive}
            />
          </div>

          {/* System Status */}
          <div>
            <SystemStatus
              isActive={systemActive}
              fps={fps}
              cameraConnected={cameraConnected}
            />
          </div>
        </div>

        {/* Global Guide standard instructions */}
        <div className="mt-6">
          <GestureGuide />
        </div>
      </main>

      {/* Guided calibration coordinates setup modal */}
      <CalibrationModal
        isOpen={isCalibrationOpen}
        onClose={() => setIsCalibrationOpen(false)}
        systemActive={systemActive}
        onCalibrationComplete={handleCalibrationComplete}
      />
    </div>
  );
}