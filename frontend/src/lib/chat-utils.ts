export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function minutesBetweenMessages(a: string, b: string): number {
  return Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 60_000;
}

export function shouldShowMessageTimestamp(
  current: { created_at: string },
  previous: { created_at: string } | null,
): boolean {
  if (!previous) return true;
  return minutesBetweenMessages(current.created_at, previous.created_at) > 5;
}

export function shouldShowMessageAvatar(
  current: { user_id: number; created_at: string },
  previous: { user_id: number; created_at: string } | null,
): boolean {
  if (!previous) return true;
  if (current.user_id !== previous.user_id) return true;
  return minutesBetweenMessages(current.created_at, previous.created_at) > 5;
}

export function formatChatTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  if (diffDays < 7) {
    return date.toLocaleDateString(undefined, { weekday: "short" });
  }

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatMatchedDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function matchSourceLabel(source: string): string {
  return source === "themed_event" ? "Themed Event match" : "Discover match";
}

export function groupMessagesByDay<T extends { created_at: string }>(
  messages: T[],
): { label: string; messages: T[] }[] {
  const groups: { label: string; messages: T[] }[] = [];

  for (const message of messages) {
    const date = new Date(message.created_at);
    const label = date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    const last = groups[groups.length - 1];
    if (last?.label === label) {
      last.messages.push(message);
    } else {
      groups.push({ label, messages: [message] });
    }
  }

  return groups;
}
