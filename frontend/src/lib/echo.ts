"use client";

import Echo from "laravel-echo";
import Pusher, { type ChannelAuthorizationData } from "pusher-js";
import { API_URL } from "@/lib/utils";
import { getToken, isAuthenticated } from "@/lib/auth";

let echoInstance: Echo<"reverb"> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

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

function scheduleReconnect() {
  if (reconnectTimer || !isAuthenticated() || !isEchoEnabled()) return;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (!echoInstance || !isAuthenticated()) return;
    echoInstance.connector.pusher.connect();
  }, 3000);
}

function bindConnectionHandlers(pusher: Pusher) {
  pusher.connection.bind("connecting", () => setConnectionState("connecting"));
  pusher.connection.bind("connected", () => setConnectionState("connected"));
  pusher.connection.bind("unavailable", () => {
    setConnectionState("disconnected");
    scheduleReconnect();
  });
  pusher.connection.bind("failed", () => {
    setConnectionState("disconnected");
    scheduleReconnect();
  });
  pusher.connection.bind("disconnected", () => {
    setConnectionState("disconnected");
    scheduleReconnect();
  });

  const current = pusher.connection.state;
  if (current === "connected") {
    setConnectionState("connected");
  } else if (current === "connecting") {
    setConnectionState("connecting");
  }
}

function createEcho(): Echo<"reverb"> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).Pusher = Pusher;

  const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http";
  const isTls = scheme === "https";

  const instance = new Echo({
    broadcaster: "reverb",
    key: process.env.NEXT_PUBLIC_REVERB_APP_KEY!,
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "localhost",
    wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    forceTLS: isTls,
    enabledTransports: ["ws", "wss"],
    // Fresh Bearer token on every channel auth — fixes stale subscriptions.
    authorizer: (channel: { name: string }) => ({
      authorize: (
        socketId: string,
        callback: (error: Error | null, data: ChannelAuthorizationData | null) => void,
      ) => {
        fetch(`${API_URL}/broadcasting/auth`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${getToken() ?? ""}`,
          },
          body: JSON.stringify({
            socket_id: socketId,
            channel_name: channel.name,
          }),
        })
          .then((res) => {
            if (!res.ok) throw new Error(`Channel auth failed (${res.status})`);
            return res.json() as Promise<ChannelAuthorizationData>;
          })
          .then((data) => callback(null, data))
          .catch((err: Error) => callback(err, null));
      },
    }),
  });

  bindConnectionHandlers(instance.connector.pusher);
  setConnectionState("connecting");

  return instance;
}

export function getEcho(): Echo<"reverb"> | null {
  if (typeof window === "undefined") return null;
  if (!isEchoEnabled()) {
    setConnectionState("unavailable");
    return null;
  }

  if (!echoInstance) {
    echoInstance = createEcho();
  }

  return echoInstance;
}

export function refreshEchoAuth(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (!echoInstance) {
    getEcho();
    return;
  }

  // Reconnect in place — channels resubscribe with a fresh token via authorizer.
  echoInstance.connector.pusher.disconnect();
  echoInstance.connector.pusher.connect();
}

export function disconnectEcho(): void {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
  setConnectionState(isEchoEnabled() ? "disconnected" : "unavailable");
}
