import { API_URL } from "@/lib/utils";
import { setToken } from "@/lib/auth";

type GoogleAuthResponse = {
  message?: string;
  token?: string;
  needs_onboarding?: boolean;
  errors?: Record<string, string[]>;
};

export async function signInWithGoogle(credential: string): Promise<GoogleAuthResponse> {
  const res = await fetch(`${API_URL}/api/v1/auth/google`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ credential }),
  });

  const data = (await res.json()) as GoogleAuthResponse;

  if (!res.ok) {
    const msg =
      data.message ??
      Object.values(data.errors ?? {})
        .flat()
        .join(" ") ??
      "Google sign-in failed";
    throw new Error(msg);
  }

  if (data.token) {
    setToken(data.token);
  }

  return data;
}
