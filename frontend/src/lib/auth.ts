import { API_URL } from "@/lib/utils";
import { disconnectEcho } from "@/lib/echo";

const TOKEN_KEY = "videomatch_token";

export const AUTH_CHANGED_EVENT = "videomatch-auth-changed";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

/** Revoke current token on the API (best-effort; ignores network/401). */
async function revokeTokenOnServer(): Promise<void> {
  const token = getToken();
  if (!token) return;

  await fetch(`${API_URL}/api/v1/auth/logout`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
}

/** Sign out: invalidate token server-side, then clear local storage. */
export async function signOut(): Promise<void> {
  try {
    await revokeTokenOnServer();
  } catch {
    /* still clear local session */
  } finally {
    disconnectEcho();
    clearToken();
    window.location.href = "/login";
  }
}
