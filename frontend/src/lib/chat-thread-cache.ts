import type { Message } from "@/lib/api";

const CACHE_PREFIX = "vmatch:thread:";
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHED_MESSAGES = 80;

type ThreadCacheEntry = {
  messages: Message[];
  hasMoreOlder: boolean;
  cachedAt: number;
};

function cacheKey(conversationId: number): string {
  return `${CACHE_PREFIX}${conversationId}`;
}

export function readThreadCache(conversationId: number): ThreadCacheEntry | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(cacheKey(conversationId));
    if (!raw) return null;

    const entry = JSON.parse(raw) as ThreadCacheEntry;
    if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
      sessionStorage.removeItem(cacheKey(conversationId));
      return null;
    }

    if (!Array.isArray(entry.messages) || entry.messages.length === 0) {
      return null;
    }

    return entry;
  } catch {
    return null;
  }
}

export function writeThreadCache(
  conversationId: number,
  messages: Message[],
  hasMoreOlder: boolean,
): void {
  if (typeof window === "undefined" || messages.length === 0) return;

  try {
    const entry: ThreadCacheEntry = {
      messages: messages.slice(-MAX_CACHED_MESSAGES),
      hasMoreOlder,
      cachedAt: Date.now(),
    };
    sessionStorage.setItem(cacheKey(conversationId), JSON.stringify(entry));
  } catch {
    // Storage full or unavailable — ignore.
  }
}

export function clearThreadCache(conversationId: number): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(cacheKey(conversationId));
}
