import { Card } from "./ui/card";
import { Slider } from "./ui/slider";

interface SensitivityControlProps {
  sensitivity: number;
  onSensitivityChange: (value: number[]) => void;
  disabled?: boolean;
}

export function SensitivityControl({
  sensitivity,
  onSensitivityChange,
  disabled = false,
}: SensitivityControlProps) {
  return (
    <Card className="p-6">
      <h3 className="font-medium text-gray-900 mb-4">Sensitivity Adjustment</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Cursor Movement</span>
          <span className="text-sm font-medium text-gray-900">{sensitivity}%</span>
        </div>
        <Slider
          value={[sensitivity]}
          onValueChange={onSensitivityChange}
          max={100}
          min={10}
          step={10}
          disabled={disabled}
          className="w-full"
        />
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Slow</span>
          <span>Fast</span>
        </div>
      </div>
    </Card>
  );
}
