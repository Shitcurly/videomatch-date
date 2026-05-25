"use client";

import { useEffect, useState } from "react";
import { AUTH_CHANGED_EVENT, isAuthenticated } from "@/lib/auth";

export function useAuthSession() {
  const [state, setState] = useState({ ready: false, authed: false });

  useEffect(() => {
    const sync = () =>
      setState({ ready: true, authed: isAuthenticated() });

    sync();
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return state;
}
