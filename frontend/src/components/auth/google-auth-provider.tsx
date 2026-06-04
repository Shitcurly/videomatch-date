"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { API_URL } from "@/lib/utils";

type GoogleAuthContextValue = {
  clientId: string | null;
  configured: boolean;
  loading: boolean;
};

const GoogleAuthContext = createContext<GoogleAuthContextValue>({
  clientId: null,
  configured: false,
  loading: true,
});

export function useGoogleAuth(): GoogleAuthContextValue {
  return useContext(GoogleAuthContext);
}

const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

export function GoogleAuthProvider({ children }: { children: ReactNode }) {
  const [clientId, setClientId] = useState<string | null>(envClientId || null);
  const [loading, setLoading] = useState(!envClientId);

  useEffect(() => {
    if (envClientId) {
      return;
    }

    let cancelled = false;

    fetch(`${API_URL}/api/v1/auth/google/config`, {
      headers: { Accept: "application/json" },
    })
      .then((res) => res.json())
      .then((data: { client_id?: string | null }) => {
        if (cancelled) {
          return;
        }
        const id = data.client_id?.trim() ?? "";
        setClientId(id || null);
      })
      .catch(() => {
        if (!cancelled) {
          setClientId(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<GoogleAuthContextValue>(
    () => ({
      clientId,
      configured: Boolean(clientId),
      loading: envClientId ? false : loading,
    }),
    [clientId, loading],
  );

  const tree = (
    <GoogleAuthContext.Provider value={value}>{children}</GoogleAuthContext.Provider>
  );

  if (!clientId) {
    return tree;
  }

  return <GoogleOAuthProvider clientId={clientId}>{tree}</GoogleOAuthProvider>;
}
