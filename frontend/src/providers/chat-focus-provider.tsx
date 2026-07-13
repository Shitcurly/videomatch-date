"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "vmatch:chat-focus-mode";

type ChatFocusContextValue = {
  focusMode: boolean;
  setFocusMode: (value: boolean) => void;
  toggleFocusMode: () => void;
};

const ChatFocusContext = createContext<ChatFocusContextValue | null>(null);

export function ChatFocusProvider({ children }: { children: ReactNode }) {
  const [focusMode, setFocusModeState] = useState(false);

  useEffect(() => {
    try {
      setFocusModeState(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // ignore
    }
  }, []);

  const setFocusMode = useCallback((value: boolean) => {
    setFocusModeState(value);
    try {
      localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch {
      // ignore
    }
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusModeState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <ChatFocusContext.Provider value={{ focusMode, setFocusMode, toggleFocusMode }}>
      {children}
    </ChatFocusContext.Provider>
  );
}

export function useChatFocus() {
  const ctx = useContext(ChatFocusContext);
  if (!ctx) {
    return {
      focusMode: false,
      setFocusMode: () => {},
      toggleFocusMode: () => {},
    };
  }
  return ctx;
}
