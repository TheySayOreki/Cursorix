import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Target, CheckCircle2, AlertTriangle } from "lucide-react";

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemActive: boolean;
  onCalibrationComplete: () => void;
}

const API_BASE_URL = "http://localhost:8000/api";

export function CalibrationModal({ isOpen, onClose, systemActive, onCalibrationComplete }: CalibrationModalProps) {
  const [step, setStep] = useState<"intro" | "topleft" | "bottomright" | "success">("intro");
  const [landmarksData, setLandmarksData] = useState<any[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  // Calibration points
  const [coords, setCoords] = useState({
    calib_x_min: 0.0,
    calib_x_max: 1.0,
    calib_y_min: 0.0,
    calib_y_max: 1.0
  });

  // Listen to landmarks during active calibration
  useEffect(() => {
    if (!isOpen || !systemActive || step === "intro" || step === "success") {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const ws = new WebSocket("ws://localhost:8001");
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.landmarks && data.landmarks.length > 0) {
          setLandmarksData(data.landmarks);
        }
      } catch (err) {
        console.error(err);
      }
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isOpen, systemActive, step]);

  const handleCapture = () => {
    if (landmarksData.length === 0) {
      alert("No hand landmarks detected. Make sure your hand is visible in the camera.");
      return;
    }

    // Get index finger tip coordinate (landmark 8)
    const indexFingerTip = landmarksData[0].points[8];
    const { x, y } = indexFingerTip;

    if (step === "topleft") {
      setCoords(prev => ({
        ...prev,
        calib_x_min: x,
        calib_y_min: y
      }));
      setStep("bottomright");
    } else if (step === "bottomright") {
      const finalCoords = {
        ...coords,
        calib_x_max: x,
        calib_y_max: y
      };

      setCoords(finalCoords);
      saveCalibration(finalCoords);
    }
  };

  const saveCalibration = async (finalCoords: typeof coords) => {
    try {
      const response = await fetch(`${API_BASE_URL}/config/calibrate/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalCoords)
      });
      const data = await response.json();
      if (data.success) {
        setStep("success");
        onCalibrationComplete();
      } else {
        alert("Failed to save calibration: " + data.message);
        setStep("intro");
      }
    } catch {
      alert("Error sending calibration coordinates to server.");
      setStep("intro");
    }
  };

  const resetFlow = () => {
    setStep("intro");
    setCoords({
      calib_x_min: 0.0,
      calib_x_max: 1.0,
      calib_y_min: 0.0,
      calib_y_max: 1.0
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[460px] bg-white border border-gray-100 rounded-xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-600 animate-pulse" />
            Hand Calibration
          </DialogTitle>
          <DialogDescription className="text-gray-500 text-sm mt-1">
            Calibrate your active workspace limits to map comfortable hand movement bounds to your screen size.
          </DialogDescription>
        </DialogHeader>

        {!systemActive ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-500 mb-3" />
            <p className="font-medium text-gray-900 mb-1">Master Control Inactive</p>
            <p className="text-sm text-gray-500 max-w-[280px]">
              Turn on **Master Control** on your dashboard before beginning calibration.
            </p>
          </div>
        ) : (
          <div className="mt-4">
            {step === "intro" && (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-800 space-y-2">
                  <p className="font-semibold">Why Calibrate?</p>
                  <p>
                    Webcams see a wider area than you comfortably reach. Setting limits avoids arm fatigue.
                  </p>
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <Button variant="outline" onClick={onClose}>Cancel</Button>
                  <Button onClick={() => setStep("topleft")}>Start Calibration</Button>
                </div>
              </div>
            )}

            {step === "topleft" && (
              <div className="space-y-4 text-center py-4">
                <div className="relative w-24 h-24 mx-auto mb-4 border-2 border-dashed border-blue-300 rounded-full flex items-center justify-center animate-spin-slow">
                  <div className="w-4 h-4 bg-blue-600 rounded-full animate-ping" />
                  <Target className="absolute w-8 h-8 text-blue-600" />
                </div>
                <p className="font-medium text-gray-900">Step 1: Top-Left Limit</p>
                <p className="text-sm text-gray-600 max-w-[320px] mx-auto">
                  Move your index finger to the **top-left corner** of your comfortable hand zone and click Capture.
                </p>
                <div className="flex justify-center gap-3 mt-6">
                  <Button variant="outline" onClick={resetFlow}>Restart</Button>
                  <Button onClick={handleCapture} disabled={landmarksData.length === 0}>
                    Capture Top-Left
                  </Button>
                </div>
                {landmarksData.length === 0 && (
                  <p className="text-xs text-red-500 animate-pulse mt-2">Waiting for hand landmark detection...</p>
                )}
              </div>
            )}

            {step === "bottomright" && (
              <div className="space-y-4 text-center py-4">
                <div className="relative w-24 h-24 mx-auto mb-4 border-2 border-dashed border-emerald-300 rounded-full flex items-center justify-center animate-spin-slow">
                  <div className="w-4 h-4 bg-emerald-600 rounded-full animate-ping" />
                  <Target className="absolute w-8 h-8 text-emerald-600" />
                </div>
                <p className="font-medium text-gray-900">Step 2: Bottom-Right Limit</p>
                <p className="text-sm text-gray-600 max-w-[320px] mx-auto">
                  Move your index finger to the **bottom-right corner** of your comfortable hand zone and click Capture.
                </p>
                <div className="flex justify-center gap-3 mt-6">
                  <Button variant="outline" onClick={resetFlow}>Restart</Button>
                  <Button onClick={handleCapture} disabled={landmarksData.length === 0}>
                    Capture Bottom-Right
                  </Button>
                </div>
                {landmarksData.length === 0 && (
                  <p className="text-xs text-red-500 animate-pulse mt-2">Waiting for hand landmark detection...</p>
                )}
              </div>
            )}

            {step === "success" && (
              <div className="space-y-4 text-center py-4">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-2 animate-bounce" />
                <p className="font-semibold text-lg text-gray-900">Calibration Completed!</p>
                <p className="text-sm text-gray-600 max-w-[320px] mx-auto">
                  Your cursor workspace box has been saved. Movement tracking is now scaled to your hand limits.
                </p>
                <div className="flex justify-center gap-3 mt-6">
                  <Button onClick={onClose} className="w-full sm:w-auto">Finish</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>

      <style>{`
        .animate-spin-slow {
          animation: spin 10s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </Dialog>
  );
}
