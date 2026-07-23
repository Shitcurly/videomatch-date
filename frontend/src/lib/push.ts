"use client";

import { api } from "@/lib/api";
import type { InboxNotification } from "@/lib/notifications";
import { shouldShowToast } from "@/lib/notifications";

const ENV_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
let runtimePublicKey: string | null | undefined;

export type PushState = "unsupported" | "default" | "granted" | "denied";

export function notificationApiSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function pushSupported(): boolean {
  return (
    notificationApiSupported() &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function pushState(): PushState {
  if (!notificationApiSupported()) return "unsupported";
  return Notification.permission as PushState;
}

async function resolveVapidPublicKey(): Promise<string | null> {
  if (ENV_PUBLIC_KEY) return ENV_PUBLIC_KEY;
  if (runtimePublicKey !== undefined) return runtimePublicKey;

  try {
    const res = await api.getPushConfig();
    runtimePublicKey = res.public_key;
    return runtimePublicKey;
  } catch {
    runtimePublicKey = null;
    return null;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export async function registerServiceWorker(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch {
    // Service worker registration is best-effort.
  }
}

/** Ask for OS notification permission (and subscribe to Web Push when possible). */
export async function subscribeToPush(): Promise<boolean> {
  if (!notificationApiSupported()) return false;

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return false;

  // Local OS notifications work with permission alone. Push needs VAPID + SW.
  if (!pushSupported()) return true;

  const publicKey = await resolveVapidPublicKey();
  if (!publicKey) return true;

  try {
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      }));

    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return true;

    await api.subscribePush({
      endpoint: json.endpoint,
      keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
    });
  } catch {
    // Permission granted — local system notifications still work.
  }

  return true;
}

export async function unsubscribeFromPush(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;

  await api.unsubscribePush(subscription.endpoint).catch(() => {});
  await subscription.unsubscribe();
}

/**
 * Show an OS notification when the user is away from VideoMatch
 * (other tab, minimized, or another app focused).
 */
export function shouldShowSystemNotification(
  notification: InboxNotification,
): boolean {
  if (!notificationApiSupported()) return false;
  if (Notification.permission !== "granted") return false;

  // Already looking at this conversation / room — no OS noise.
  if (
    document.visibilityState === "visible" &&
    document.hasFocus() &&
    !shouldShowToast(notification)
  ) {
    return false;
  }

  // Away from the tab, or another window has focus.
  // (Focused on another in-app page → toast only.)
  return document.visibilityState === "hidden" || !document.hasFocus();
}

export async function showSystemNotification(
  notification: InboxNotification,
): Promise<void> {
  if (!shouldShowSystemNotification(notification)) return;

  const href = notification.href || "/";
  const absoluteUrl =
    typeof window !== "undefined"
      ? new URL(href, window.location.origin).href
      : href;

  const tagBase =
    typeof notification.meta?.conversation_id === "number"
      ? `conversation-${notification.meta.conversation_id}`
      : `${notification.type}-${notification.id}`;

  const options: NotificationOptions & { renotify?: boolean } = {
    body: notification.body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: tagBase,
    renotify: true,
    data: { url: absoluteUrl, type: notification.type },
  };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(notification.title, options);
      return;
    }
  } catch {
    // Fall through to Notification constructor.
  }

  try {
    const n = new Notification(notification.title, options);
    n.onclick = () => {
      window.focus();
      window.location.assign(href);
      n.close();
    };
  } catch {
    // Browser blocked the notification.
  }
}
