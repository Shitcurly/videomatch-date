"use client";

import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { API_URL } from "@/lib/utils";
import { getToken, isAuthenticated } from "@/lib/auth";

const ECHO_GLOBAL_KEY = "__videomatchEcho";

type ChannelAuthPayload = {
  auth: string;
  channel_data?: string;
};

let echoInstance: Echo<"reverb"> | null = null;

export const ECHO_RECONNECTED_EVENT = "videomatch:echo-reconnected";
export const ECHO_DISCONNECT_EVENT = "videomatch:echo-disconnect";
export const ECHO_FLUSH_PENDING_EVENT = "videomatch:echo-flush-pending";

export type EchoConnectionState = "unavailable" | "connecting" | "connected" | "disconnected";

let connectionState: EchoConnectionState = "unavailable";
const connectionListeners = new Set<(state: EchoConnectionState) => void>();

function setConnectionState(state: EchoConnectionState) {
  if (connectionState === state) return;
  connectionState = state;
  connectionListeners.forEach((listener) => listener(state));
}

function syncConnectionStateFromPusher(pusher: Pusher): void {
  const current = pusher.connection.state;
  if (current === "connected") {
    setConnectionState("connected");
  } else if (current === "connecting") {
    setConnectionState("connecting");
  } else if (current === "unavailable" || current === "failed") {
    setConnectionState("disconnected");
  }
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

function getStoredEcho(): Echo<"reverb"> | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as Record<string, Echo<"reverb"> | undefined>)[ECHO_GLOBAL_KEY] ?? null;
}

function storeEcho(instance: Echo<"reverb"> | null): void {
  if (typeof window === "undefined") return;
  (window as unknown as Record<string, Echo<"reverb"> | undefined>)[ECHO_GLOBAL_KEY] =
    instance ?? undefined;
}

function bindConnectionHandlers(pusher: Pusher) {
  if ((pusher as unknown as { __videomatchBound?: boolean }).__videomatchBound) {
    syncConnectionStateFromPusher(pusher);
    return;
  }
  (pusher as unknown as { __videomatchBound?: boolean }).__videomatchBound = true;

  let hasConnectedBefore = false;

  pusher.connection.bind("connecting", () => setConnectionState("connecting"));
  pusher.connection.bind("connected", () => {
    setConnectionState("connected");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(ECHO_FLUSH_PENDING_EVENT));
    }
    if (typeof window !== "undefined" && hasConnectedBefore) {
      window.dispatchEvent(new CustomEvent(ECHO_RECONNECTED_EVENT));
    }
    hasConnectedBefore = true;
  });
  pusher.connection.bind("unavailable", () => setConnectionState("disconnected"));
  pusher.connection.bind("failed", () => setConnectionState("disconnected"));
  pusher.connection.bind("disconnected", () => setConnectionState("disconnected"));

  syncConnectionStateFromPusher(pusher);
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
    enabledTransports: isTls ? ["wss", "ws"] : ["ws"],
    cluster: "",
    disableStats: true,
    authorizer: (channel: { name: string }) => ({
      authorize: (
        socketId: string,
        callback: (error: Error | null, data: ChannelAuthPayload | null) => void,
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
            return res.json() as Promise<ChannelAuthPayload>;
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
  if (!isAuthenticated()) {
    setConnectionState("disconnected");
    return null;
  }

  if (!echoInstance) {
    echoInstance = getStoredEcho();
  }
  if (!echoInstance) {
    echoInstance = createEcho();
    storeEcho(echoInstance);
  } else {
    bindConnectionHandlers(echoInstance.connector.pusher);
  }

  return echoInstance;
}

export function refreshEchoAuth(): void {
  if (!echoInstance) {
    getEcho();
    return;
  }

  // Reconnect in place — channels resubscribe with a fresh token via authorizer.
  echoInstance.connector.pusher.disconnect();
  echoInstance.connector.pusher.connect();
}

export function disconnectEcho(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ECHO_DISCONNECT_EVENT));
  }
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
  storeEcho(null);
  setConnectionState(isEchoEnabled() ? "disconnected" : "unavailable");
}
