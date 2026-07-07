import { Card } from "./ui/card";
import { Hand, MousePointer, Move, Scroll } from "lucide-react";

interface GestureDetectionProps {
  isActive: boolean;
  currentGesture: string;
}

const gestureIcons: Record<string, any> = {
  idle: Hand,
  cursor: MousePointer,
  drag: Move,
  scroll: Scroll,
};

export function GestureDetection({ isActive, currentGesture }: GestureDetectionProps) {
  const GestureIcon = gestureIcons[currentGesture] || Hand;

  return (
    <Card className="p-6">
      <h3 className="font-medium text-gray-900 mb-4">Gesture Detection</h3>
      <div className="flex flex-col items-center justify-center py-8">
        {isActive ? (
          <>
            <div className="flex items-center justify-center w-20 h-20 bg-blue-50 rounded-full mb-4">
              <GestureIcon className="w-10 h-10 text-blue-600" />
            </div>
            <p className="text-lg font-medium text-gray-900 capitalize">
              {currentGesture}
            </p>
            <p className="text-sm text-gray-500 mt-1">Current gesture</p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <Hand className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-lg font-medium text-gray-400">No Detection</p>
            <p className="text-sm text-gray-400 mt-1">System inactive</p>
          </>
        )}
      </div>
    </Card>
  );
}
