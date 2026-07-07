import { Card } from "./ui/card";
import { Circle, Video, Gauge } from "lucide-react";

interface SystemStatusProps {
  isActive: boolean;
  fps: number;
  cameraConnected: boolean;
}

export function SystemStatus({ isActive, fps, cameraConnected }: SystemStatusProps) {
  return (
    <Card className="p-6">
      <h3 className="font-medium text-gray-900 mb-4">System Status</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center space-x-2">
            <Circle
              className={`w-3 h-3 ${
                isActive ? "fill-green-500 text-green-500" : "fill-gray-400 text-gray-400"
              }`}
            />
            <span className="text-sm text-gray-600">Tracking State</span>
          </div>
          <span className={`text-sm font-medium ${isActive ? "text-green-600" : "text-gray-500"}`}>
            {isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="flex items-center justify-between py-2">
          <div className="flex items-center space-x-2">
            <Video className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">Camera Status</span>
          </div>
          <span
            className={`text-sm font-medium ${
              cameraConnected ? "text-green-600" : "text-red-600"
            }`}
          >
            {cameraConnected ? "Connected" : "Disconnected"}
          </span>
        </div>

        <div className="flex items-center justify-between py-2">
          <div className="flex items-center space-x-2">
            <Gauge className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">Frame Rate</span>
          </div>
          <span className="text-sm font-medium text-gray-900">{fps} FPS</span>
        </div>
      </div>
    </Card>
  );
}
