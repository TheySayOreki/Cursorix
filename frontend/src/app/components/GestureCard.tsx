import { LucideIcon } from "lucide-react";
import { Switch } from "./ui/switch";
import { Card } from "./ui/card";

interface GestureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export function GestureCard({
  icon: Icon,
  title,
  description,
  enabled,
  onToggle,
}: GestureCardProps) {
  return (
    <Card className="p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-4 flex-1">
          <div className="flex items-center justify-center w-12 h-12 bg-blue-50 rounded-lg flex-shrink-0">
            <Icon className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-600">{description}</p>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} className="ml-4" />
      </div>
    </Card>
  );
}
