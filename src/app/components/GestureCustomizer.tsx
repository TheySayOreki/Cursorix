import { useState, useEffect } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Sliders, Check, Save } from "lucide-react";

interface GestureCustomizerProps {
  onMappingsChanged?: () => void;
  authenticated: boolean;
}

const API_BASE_URL = "http://localhost:8000/api";

const actionOptions = [
  { value: "cursor", label: "Cursor Movement" },
  { value: "left_click", label: "Left Click" },
  { value: "right_click", label: "Right Click" },
  { value: "scroll", label: "Scroll" },
  { value: "drag", label: "Drag & Move" },
  { value: "idle", label: "No Action (Idle)" }
];

const gestureList = [
  { key: "point", label: "Index Finger Extended", default: "cursor" },
  { key: "pinch", label: "Index & Thumb Pinch", default: "left_click" },
  { key: "two_fingers", label: "Index & Middle Extended", default: "right_click" },
  { key: "open_hand", label: "All Fingers Extended", default: "scroll" },
  { key: "fist", label: "Closed Fist", default: "drag" }
];

export function GestureCustomizer({ onMappingsChanged, authenticated }: GestureCustomizerProps) {
  const [mappings, setMappings] = useState<Record<string, string>>({
    point: "cursor",
    pinch: "left_click",
    two_fingers: "right_click",
    open_hand: "scroll",
    fist: "drag"
  });
  const [saving, setSaving] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Fetch config on mount
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/config/`);
        const data = await response.json();
        if (data.success && data.gesture_mappings) {
          setMappings(data.gesture_mappings);
        }
      } catch (err) {
        console.error("Error fetching mappings:", err);
      }
    };
    fetchConfig();
  }, [authenticated]);

  const handleChange = (gestureKey: string, actionValue: string) => {
    setMappings(prev => ({
      ...prev,
      [gestureKey]: actionValue
    }));
  };

  const handleSave = async () => {
    if (!authenticated) {
      alert("Please login to save your custom mapping configuration.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/config/save/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gesture_mappings: mappings })
      });
      const data = await response.json();
      if (data.success) {
        setShowSavedToast(true);
        setTimeout(() => setShowSavedToast(false), 3000);
        if (onMappingsChanged) onMappingsChanged();
      } else {
        alert("Failed to save configuration: " + data.message);
      }
    } catch {
      alert("Error saving configurations.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium text-gray-900 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-blue-600" />
          Gesture Mapper
        </h3>
        {showSavedToast && (
          <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
      </div>

      <div className="space-y-4">
        {gestureList.map((gesture) => (
          <div key={gesture.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1.5 border-b border-gray-100 last:border-b-0">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900">{gesture.label}</span>
              <span className="text-xs text-gray-400 capitalize">Gesture Key: {gesture.key}</span>
            </div>
            <select
              value={mappings[gesture.key] || "idle"}
              onChange={(e) => handleChange(gesture.key, e.target.value)}
              className="w-full sm:w-[180px] bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 p-2 outline-none cursor-pointer hover:bg-gray-100 transition-colors"
            >
              {actionOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save Config Mapping"}
        </Button>
        {!authenticated && (
          <p className="text-xs text-center text-amber-600 bg-amber-50 py-1 rounded">
            Login is required to persist configs permanently.
          </p>
        )}
      </div>
    </Card>
  );
}
