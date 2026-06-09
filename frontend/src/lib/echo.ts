"use client";

import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { API_URL } from "@/lib/utils";
import { getToken } from "@/lib/auth";

let echoInstance: Echo<"reverb"> | null = null;

export type EchoConnectionState = "unavailable" | "connecting" | "connected" | "disconnected";

let connectionState: EchoConnectionState = "unavailable";
const connectionListeners = new Set<(state: EchoConnectionState) => void>();

function setConnectionState(state: EchoConnectionState) {
  if (connectionState === state) return;
  connectionState = state;
  connectionListeners.forEach((listener) => listener(state));
}

export function getEchoConnectionState(): EchoConnectionState {
  return connectionState;
}

/** Subscribe to WebSocket connection state changes. Returns an unsubscribe function. */
export function subscribeEchoConnection(
  listener: (state: EchoConnectionState) => void,
): () => void {
  connectionListeners.add(listener);
  listener(connectionState);
  return () => connectionListeners.delete(listener);
}

export function isEchoEnabled(): boolean {
  return !!process.env.NEXT_PUBLIC_REVERB_APP_KEY;
}

function authHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${getToken() ?? ""}`,
    Accept: "application/json",
  };
}

function bindConnectionHandlers(pusher: Pusher) {
  pusher.connection.bind("connecting", () => setConnectionState("connecting"));
  pusher.connection.bind("connected", () => setConnectionState("connected"));
  pusher.connection.bind("unavailable", () => setConnectionState("disconnected"));
  pusher.connection.bind("failed", () => setConnectionState("disconnected"));
  pusher.connection.bind("disconnected", () => setConnectionState("disconnected"));

  const current = pusher.connection.state;
  if (current === "connected") {
    setConnectionState("connected");
  } else if (current === "connecting") {
    setConnectionState("connecting");
  }
}

export function getEcho(): Echo<"reverb"> | null {
  if (typeof window === "undefined") return null;
  if (!isEchoEnabled()) {
    setConnectionState("unavailable");
    return null;
  }

  if (!echoInstance) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).Pusher = Pusher;

    const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http";
    const isTls = scheme === "https";

    echoInstance = new Echo({
      broadcaster: "reverb",
      key: process.env.NEXT_PUBLIC_REVERB_APP_KEY!,
      wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "localhost",
      wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
      wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
      forceTLS: isTls,
      enabledTransports: ["ws", "wss"],
      authEndpoint: `${API_URL}/broadcasting/auth`,
      auth: { headers: authHeaders() },
    });

    bindConnectionHandlers(echoInstance.connector.pusher);
    setConnectionState("connecting");
  }

  return echoInstance;
}

/** Drop the Echo instance so the next getEcho() reconnects with a fresh token. */
export function refreshEchoAuth(): void {
  disconnectEcho();
}

export function disconnectEcho(): void {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
  setConnectionState(isEchoEnabled() ? "disconnected" : "unavailable");
}
