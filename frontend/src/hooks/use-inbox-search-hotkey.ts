"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { focusInboxSearch } from "@/lib/inbox-search";

export function useInboxSearchHotkey() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      if (e.shiftKey || e.altKey) return;

      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      e.preventDefault();

      if (pathname.startsWith("/messages")) {
        focusInboxSearch();
        return;
      }

      router.push("/messages?focus=search");
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pathname, router]);
}
