import { Card } from "./ui/card";
import { Switch } from "./ui/switch";
import { Power } from "lucide-react";

interface MasterControlProps {
  isActive: boolean;
  onToggle: (enabled: boolean) => void;
  disabled?: boolean;
}

export function MasterControl({ isActive, onToggle, disabled = false }: MasterControlProps) {
  return (
    <Card className="p-8 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div
            className={`flex items-center justify-center w-16 h-16 rounded-full ${
              isActive ? "bg-blue-600" : "bg-gray-300"
            }`}
          >
            <Power className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-1">
              Master Control
            </h2>
            <p className="text-gray-600">
              {disabled && !isActive
                ? "Connecting…"
                : isActive
                  ? "Gesture tracking is active"
                  : "Activate gesture tracking"}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end space-y-2">
          <Switch
            checked={isActive}
            onCheckedChange={onToggle}
            className="scale-150"
            disabled={disabled}
          />
          <span
            className={`text-sm font-medium ${
              isActive ? "text-green-600" : "text-gray-500"
            }`}
          >
            {isActive ? "ON" : "OFF"}
          </span>
        </div>
      </div>
    </Card>
  );
}
