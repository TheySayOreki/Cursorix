import { useState, useEffect, useCallback } from "react";
import { Navbar } from "../components/Navbar";
import { MasterControl } from "../components/MasterControl";
import { WebcamPreview } from "../components/WebcamPreview";
import { GestureDetection } from "../components/GestureDetection";
import { SensitivityControl } from "../components/SensitivityControl";
import { GestureGuide } from "../components/GestureGuide";
import { SystemStatus } from "../components/SystemStatus";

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

  // Poll status when active; handle errors without crashing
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
        const data = await parseJsonSafe<{ success?: boolean; fps?: number; camera_connected?: boolean; current_gesture?: string; sensitivity?: number }>(response);
        if (data && data.success !== false) {
          setBackendOffline(false);
          failedPolls = 0;
          setFps(data.fps ?? 0);
          setCameraConnected(data.camera_connected ?? false);
          setCurrentGesture(data.current_gesture ?? "idle");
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
    if (!systemActive) return;
    try {
      const response = await fetch(`${API_BASE_URL}/sensitivity/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sensitivity: newSensitivity }),
      });
      await parseJsonSafe(response);
    } catch {
      // Non-blocking; sensitivity may still apply after next status poll
    }
  }, [systemActive]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar isTracking={systemActive} />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">
            A modern control environment built on responsive gesture recognition.
          </p>
        </div>

        {backendOffline && (
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
            Backend unavailable. Start Django at <code className="bg-amber-100 px-1 rounded">python manage.py runserver</code> in the backend folder.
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
          {/* Left Column - Camera Feed */}
          <div className="lg:col-span-2">
            <WebcamPreview isActive={systemActive} />
          </div>

          {/* Right Column - Gesture Guide */}
          <div>
            <GestureGuide />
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
      </main>
    </div>
  );
}