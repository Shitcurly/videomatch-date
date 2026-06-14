import { API_URL } from "@/lib/utils";

const TOKEN_KEY = "videomatch_admin_token";

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
  totp_enabled?: boolean;
};

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function isAdminAuthenticated(): boolean {
  return !!getAdminToken();
}

export function hasAdminPermission(
  admin: AdminUser | null,
  permission: string,
): boolean {
  return !!admin?.permissions.includes(permission);
}

export async function signOutAdmin(): Promise<void> {
  const token = getAdminToken();
  if (token) {
    try {
      await fetch(`${API_URL}/api/v1/admin/auth/logout`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      // still clear local session
    }
  }
  clearAdminToken();
  window.location.href = "/admin/login";
}
