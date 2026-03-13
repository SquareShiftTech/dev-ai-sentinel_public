import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bell } from "lucide-react";
import { NotificationsListView } from "@/components/NotificationsListView";
import { NotificationDetailPanel } from "@/components/NotificationDetailPanel";
import { useUser } from "@/contexts/UserContext";
import { fetchNotifications } from "@/lib/notificationsApi";
import type { NotificationItem } from "@/types/notifications";

export default function NotificationsPage() {
  const { viewingUser } = useUser();
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);

  const { data: notifications = [], isLoading, error, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
  });

  const handleNotificationClick = (id: string) => {
    const n = notifications.find((x) => x.id === id) ?? null;
    setSelectedNotification(n);
  };

  return (
    <div className="page-container-full flex flex-col h-full min-h-0">
      <div className="page-header shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Bell className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">Alerts and events for {viewingUser.name}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-1 min-h-0 gap-0">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <NotificationsListView
            notifications={notifications}
            isLoading={isLoading}
            isError={!!error}
            onRetry={refetch}
            emptyMessage="No notifications from the server."
            emptyFilterMessage="No notifications match your filters."
            onNotificationClick={handleNotificationClick}
          />
        </div>
      </div>
      <NotificationDetailPanel
        notification={selectedNotification}
        open={selectedNotification !== null}
        onClose={() => setSelectedNotification(null)}
      />
    </div>
  );
}
