"use client";

import { useEffect, type RefObject } from "react";

const STYLE_ID = "vmatch-emoji-mart-scrollbar-fix";

const HIDE_SCROLLBAR_CSS = `
.scroll {
  scrollbar-width: none !important;
  padding-right: 0 !important;
}
.scroll::-webkit-scrollbar {
  width: 0 !important;
  height: 0 !important;
  display: none !important;
}
`;

function patchEmojiMartHost(host: Element) {
  const el = host as HTMLElement;
  const sr = el.shadowRoot;
  if (!sr) return;
  if (sr.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = HIDE_SCROLLBAR_CSS;
  sr.appendChild(style);
}

/**
 * emoji-mart's `.scroll` uses padding-right:0 so the scrollbar overlays emojis.
 * Inject a hide-scrollbar stylesheet into each picker's shadow root (chat-consistent).
 */
export function useEmojiMartScrollbarFix(
  containerRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    if (!enabled) return;
    const root = containerRef.current;
    if (!root) return;

    const patchAll = () => {
      root.querySelectorAll("em-emoji-picker").forEach(patchEmojiMartHost);
    };

    patchAll();
    const mo = new MutationObserver(patchAll);
    mo.observe(root, { childList: true, subtree: true });

    // Picker mounts async via dynamic import / custom element upgrade.
    const t1 = window.setTimeout(patchAll, 50);
    const t2 = window.setTimeout(patchAll, 250);

    return () => {
      mo.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [containerRef, enabled]);
}
