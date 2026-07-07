import { disconnectEcho } from "@/lib/echo";

// The auth token now lives in an httpOnly cookie the browser sends
// automatically (see the same-origin proxy in next.config.ts). JS can no longer
// read it, so XSS cannot exfiltrate it. This flag is a non-sensitive UI signal
// only ("we believe a session exists"); it is not a credential.
const AUTH_FLAG_KEY = "videomatch_authed";

export const AUTH_CHANGED_EVENT = "videomatch-auth-changed";

export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_FLAG_KEY) === "1";
}

/** Record that the user just authenticated (cookie was set by the API). */
export function markAuthed(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_FLAG_KEY, "1");
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

/** Clear the local session signal (e.g. on logout or a 401). */
export function clearAuthed(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_FLAG_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

/** Revoke the session cookie on the API (best-effort; ignores network/401). */
async function revokeSessionOnServer(): Promise<void> {
  await fetch(`/api/v1/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
}

/** Sign out: invalidate the session server-side, then clear local state. */
export async function signOut(): Promise<void> {
  try {
    await revokeSessionOnServer();
  } catch {
    /* still clear local session */
  } finally {
    disconnectEcho();
    clearAuthed();
    window.location.href = "/login";
  }
}
