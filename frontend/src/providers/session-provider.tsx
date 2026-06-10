"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, type AuthUser } from "@/lib/api";
import { AUTH_CHANGED_EVENT } from "@/lib/auth";

type SessionContextValue = {
  userId: number | undefined;
  user: AuthUser | undefined;
};

const SessionContext = createContext<SessionContextValue>({
  userId: undefined,
  user: undefined,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser>();

  const load = () => {
    api
      .getMe()
      .then((r) => setUser(r.user))
      .catch(() => setUser(undefined));
  };

  useEffect(() => {
    load();
    window.addEventListener(AUTH_CHANGED_EVENT, load);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, load);
  }, []);

  return (
    <SessionContext.Provider value={{ userId: user?.id, user }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
