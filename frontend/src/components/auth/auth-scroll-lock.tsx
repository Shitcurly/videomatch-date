"use client";

import { useEffect } from "react";

/** Prevents document-level scrollbars on auth routes (register form column). */
export function AuthScrollLock() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    html.classList.add("auth-scroll-locked");

    return () => {
      html.classList.remove("auth-scroll-locked");
    };
  }, []);

  return null;
}
