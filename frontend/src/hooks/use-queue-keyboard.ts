"use client";

import { useEffect } from "react";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function useQueueKeyboard<T extends { id: number }>(
  items: T[],
  selectedId: number | null,
  onSelect: (id: number) => void,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled || items.length === 0) return;

    function onKeyDown(e: KeyboardEvent) {
      if (isTypingTarget(e.target)) return;
      if (e.key !== "j" && e.key !== "k") return;

      e.preventDefault();
      const currentIndex = items.findIndex((item) => item.id === selectedId);
      const startIndex = currentIndex >= 0 ? currentIndex : 0;

      const nextIndex =
        e.key === "j"
          ? Math.min(startIndex + 1, items.length - 1)
          : Math.max(startIndex - 1, 0);

      onSelect(items[nextIndex].id);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items, selectedId, onSelect, enabled]);
}
