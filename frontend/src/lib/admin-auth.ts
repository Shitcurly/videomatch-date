// The admin auth token now lives in an httpOnly cookie (vm_admin_token) the
// browser sends automatically via the same-origin proxy. This flag is only a
// non-sensitive UI signal that a session is believed to exist.
const AUTH_FLAG_KEY = "videomatch_admin_authed";

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
  totp_enabled?: boolean;
};

export function isAdminAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_FLAG_KEY) === "1";
}

export function markAdminAuthed(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_FLAG_KEY, "1");
}

export function clearAdminAuthed(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_FLAG_KEY);
}

export function hasAdminPermission(
  admin: AdminUser | null,
  permission: string,
): boolean {
  return !!admin?.permissions.includes(permission);
}

export async function signOutAdmin(): Promise<void> {
  try {
    await fetch(`/api/v1/admin/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
    });
  } catch {
    // still clear local session
  }
  clearAdminAuthed();
  window.location.href = "/admin/login";
}
