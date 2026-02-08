import { Card } from "./ui/card";
import { ScrollArea } from "./ui/scroll-area";

interface ActivityLogProps {
  activities: Array<{
    time: string;
    action: string;
  }>;
}

export function ActivityLog({ activities }: ActivityLogProps) {
  return (
    <Card className="p-6">
      <h3 className="font-medium text-gray-900 mb-4">Activity Log</h3>
      <ScrollArea className="h-[280px]">
        <div className="space-y-2 pr-4">
          {activities.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No activity detected yet
            </p>
          ) : (
            activities.map((activity, index) => (
              <div
                key={index}
                className="flex items-start space-x-3 text-sm py-2 border-b border-gray-100 last:border-0"
              >
                <span className="text-gray-500 text-xs font-mono flex-shrink-0 mt-0.5">
                  {activity.time}
                </span>
                <span className="text-gray-900">{activity.action}</span>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </Card>
  );
}
