import { useState, useEffect } from "react";
import { Card } from "./ui/card";
import { Camera } from "lucide-react";
import { LandmarkVisualizer } from "./LandmarkVisualizer";

interface WebcamPreviewProps {
  isActive: boolean;
  onGestureDetected?: (gesture: string) => void;
}

const API_BASE_URL = "http://localhost:8000/api";

export function WebcamPreview({ isActive, onGestureDetected }: WebcamPreviewProps) {
  const [streamError, setStreamError] = useState(false);
  
  useEffect(() => {
    if (!isActive) setStreamError(false);
  }, [isActive]);

  return (
    <Card className="p-6">
      <h3 className="font-medium text-gray-900 mb-4">Live Hand Tracking</h3>
      <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
        {isActive ? (
          <>
            {streamError ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <Camera className="w-12 h-12 mx-auto mb-2 opacity-70" />
                  <p className="text-sm">Stream unavailable</p>
                  <p className="text-xs mt-1">Turn off and on Master Control to retry</p>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-full">
                <img
                  key={isActive ? "stream-on" : "stream-off"}
                  src={`${API_BASE_URL}/camera/stream/`}
                  alt="Camera feed"
                  className="w-full h-full object-contain"
                  onLoad={() => setStreamError(false)}
                  onError={() => setStreamError(true)}
                />
                
                <LandmarkVisualizer
                  isActive={isActive}
                  onGestureDetected={onGestureDetected}
                />
              </div>
            )}
            <div className="absolute top-4 left-4 z-20">
              <div className="flex items-center space-x-2 bg-red-500 text-white px-3 py-1.5 rounded-full text-xs font-medium">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <span>LIVE FEED + WS OVERLAY</span>
              </div>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Camera className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-600 text-sm font-medium">Camera Inactive</p>
              <p className="text-xs text-gray-500 mt-1 max-w-[240px]">
                Turn on Master Control to activate webcam tracking and WebSockets visual overlay.
              </p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm text-gray-600">Status:</span>
        <span
          className={`text-sm font-medium ${
            isActive ? "text-green-600" : "text-gray-500"
          }`}
        >
          {isActive ? "Camera + WebSockets Active" : "Camera Inactive"}
        </span>
      </div>
    </Card>
  );
}
