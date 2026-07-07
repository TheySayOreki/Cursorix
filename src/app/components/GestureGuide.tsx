import { Card } from "./ui/card";
import { Hand, MousePointerClick, MousePointer, Scroll, Move } from "lucide-react";

const gestures = [
  {
    icon: Hand,
    name: "Open Hand",
    action: "Scroll",
  },
  {
    icon: MousePointerClick,
    name: "Index & Thumb Pinch",
    action: "Left Click",
  },
  {
    icon: MousePointer,
    name: "Two Fingers",
    action: "Right Click",
  },
  {
    icon: Scroll,
    name: "Index Finger",
    action: "Cursor Movement",
  },
  {
    icon: Move,
    name: "Closed Fist",
    action: "Drag & Move",
  },
];

export function GestureGuide() {
  return (
    <Card className="p-6">
      <h3 className="font-medium text-gray-900 mb-4">Gesture Guide</h3>
      <div className="space-y-3">
        {gestures.map((gesture, index) => {
          const Icon = gesture.icon;
          return (
            <div
              key={index}
              className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center justify-center w-10 h-10 bg-white rounded-lg flex-shrink-0">
                <Icon className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{gesture.name}</p>
                <p className="text-xs text-gray-600">{gesture.action}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
