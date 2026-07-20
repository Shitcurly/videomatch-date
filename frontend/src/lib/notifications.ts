export type NotificationType =
  | "match"
  | "meet_link"
  | "message"
  | "interest"
  | "support"
  | "reaction"
  | "event_reminder";

/** Window event that asks the NotificationBell to open its panel. */
export const OPEN_NOTIFICATIONS_EVENT = "videomatch:open-notifications";

export type InboxNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string | null;
  meta?: Record<string, unknown>;
  read_at?: string | null;
  created_at: string;
};

export type ToastNotification = InboxNotification & {
  toastKey: string;
};

export function shouldShowToast(notification: InboxNotification): boolean {
  if (typeof window === "undefined") return true;

  const conversationId = notification.meta?.conversation_id;
  if (
    notification.type === "message" ||
    notification.type === "meet_link" ||
    notification.type === "reaction"
  ) {
    if (conversationId && window.location.pathname === `/messages/${conversationId}`) {
      return false;
    }
  }

  const occurrenceId = notification.meta?.occurrence_id;
  if (notification.type === "interest" && occurrenceId) {
    if (window.location.pathname === `/themed-event-room/${occurrenceId}`) {
      return false;
    }
  }

  if (notification.type === "event_reminder") {
    if (occurrenceId && window.location.pathname === `/themed-event-room/${occurrenceId}`) {
      return false;
    }
    if (window.location.pathname === "/bookings") {
      return false;
    }
  }

  return true;
}

export function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function notificationIcon(type: NotificationType): string {
  switch (type) {
    case "match":
      return "✦";
    case "meet_link":
      return "◉";
    case "interest":
      return "♡";
    case "reaction":
      return "☺";
    case "event_reminder":
      return "⏰";
    case "support":
      return "◎";
    default:
      return "✉";
  }
}
