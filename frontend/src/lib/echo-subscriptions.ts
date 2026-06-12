"use client";

import type { Channel } from "laravel-echo";
import {
  ECHO_DISCONNECT_EVENT,
  ECHO_FLUSH_PENDING_EVENT,
  ECHO_RECONNECTED_EVENT,
  getEcho,
  subscribeEchoConnection,
} from "@/lib/echo";

type ListenAllChannel = Channel & {
  listenToAll: (callback: (eventName: string, payload: unknown) => void) => void;
};

type ChannelEntry = {
  channel: Channel;
  refs: number;
  listeningAll: boolean;
};

function bindListenToAll(
  channel: Channel,
  callback: (eventName: string, payload: unknown) => void,
): void {
  (channel as ListenAllChannel).listenToAll(callback);
}

type PendingListener = {
  channelName: string;
  event: string;
  handler: (payload: unknown) => void;
};

const channels = new Map<string, ChannelEntry>();
const eventListeners = new Map<string, Map<string, Set<(payload: unknown) => void>>>();
const pendingListeners: PendingListener[] = [];

function normalizeEvent(event: string): string {
  return event.startsWith(".") ? event.slice(1) : event;
}

function dispatch(channelName: string, event: string, payload: unknown): void {
  eventListeners.get(channelName)?.get(event)?.forEach((handler) => handler(payload));
}

function ensureListenToAll(channelName: string, entry: ChannelEntry): void {
  if (entry.listeningAll) return;

  entry.listeningAll = true;
  bindListenToAll(entry.channel, (eventName, payload) => {
    const normalized = normalizeEvent(eventName);
    dispatch(channelName, normalized, payload);
  });
}

function ensureChannel(channelName: string): ChannelEntry | null {
  const echo = getEcho();
  if (!echo) return null;

  let entry = channels.get(channelName);
  if (!entry) {
    const channel = echo.private(channelName);
    entry = { channel, refs: 0, listeningAll: false };
    channels.set(channelName, entry);
    if (!eventListeners.has(channelName)) {
      eventListeners.set(channelName, new Map());
    }
    ensureListenToAll(channelName, entry);
  }

  return entry;
}

function attachListener(
  channelName: string,
  event: string,
  handler: (payload: unknown) => void,
): boolean {
  const normalizedEvent = normalizeEvent(event);
  const listeners = eventListeners.get(channelName) ?? new Map();
  if (!eventListeners.has(channelName)) {
    eventListeners.set(channelName, listeners);
  }

  const entry = ensureChannel(channelName);
  if (!entry) {
    return false;
  }

  if (!listeners.has(normalizedEvent)) {
    listeners.set(normalizedEvent, new Set());
  }

  listeners.get(normalizedEvent)!.add(handler);
  entry.refs += 1;
  return true;
}

export function flushPendingListeners(): void {
  if (pendingListeners.length === 0) return;

  const remaining: PendingListener[] = [];
  for (const pending of pendingListeners) {
    if (!attachListener(pending.channelName, pending.event, pending.handler)) {
      remaining.push(pending);
    }
  }
  pendingListeners.length = 0;
  pendingListeners.push(...remaining);
}

export function clearPrivateChannels(): void {
  const echo = getEcho();
  for (const channelName of channels.keys()) {
    echo?.leave(channelName);
  }
  channels.clear();
  eventListeners.clear();
  pendingListeners.length = 0;
}

export function getActivePrivateChannel(channelName: string): Channel | null {
  return channels.get(channelName)?.channel ?? null;
}

export function subscribePrivateChannel(
  channelName: string,
  event: string,
  handler: (payload: unknown) => void,
): () => void {
  const normalizedEvent = normalizeEvent(event);

  if (!attachListener(channelName, normalizedEvent, handler)) {
    pendingListeners.push({ channelName, event: normalizedEvent, handler });
    queueMicrotask(flushPendingListeners);
  }

  return () => {
    const listeners = eventListeners.get(channelName);
    const entry = channels.get(channelName);

    listeners?.get(normalizedEvent)?.delete(handler);

    const pendingIdx = pendingListeners.findIndex(
      (p) =>
        p.channelName === channelName &&
        p.event === normalizedEvent &&
        p.handler === handler,
    );
    if (pendingIdx >= 0) {
      pendingListeners.splice(pendingIdx, 1);
    }

    if (!entry) return;

    entry.refs -= 1;
    if (entry.refs <= 0) {
      getEcho()?.leave(channelName);
      channels.delete(channelName);
      eventListeners.delete(channelName);
    }
  };
}

if (typeof window !== "undefined") {
  subscribeEchoConnection((state) => {
    if (state === "connected") {
      flushPendingListeners();
    }
  });

  window.addEventListener(ECHO_RECONNECTED_EVENT, flushPendingListeners);
  window.addEventListener(ECHO_FLUSH_PENDING_EVENT, flushPendingListeners);
  window.addEventListener(ECHO_DISCONNECT_EVENT, clearPrivateChannels);
}
