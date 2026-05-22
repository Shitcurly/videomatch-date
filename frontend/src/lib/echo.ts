"use client";

import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { API_URL } from "@/lib/utils";
import { getToken } from "@/lib/auth";

let echoInstance: Echo<"reverb"> | null = null;

export function isEchoEnabled(): boolean {
  return !!process.env.NEXT_PUBLIC_REVERB_APP_KEY;
}

export function getEcho(): Echo<"reverb"> | null {
  if (typeof window === "undefined") return null;
  if (!isEchoEnabled()) return null;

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
      auth: {
        headers: {
          Authorization: `Bearer ${getToken() ?? ""}`,
          Accept: "application/json",
        },
      },
    });
  }

  return echoInstance;
}

export function disconnectEcho(): void {
  echoInstance?.disconnect();
  echoInstance = null;
}
