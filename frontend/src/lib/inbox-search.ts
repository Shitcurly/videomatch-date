export const INBOX_SEARCH_FOCUS_EVENT = "vmatch:focus-inbox-search";

export function focusInboxSearch() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(INBOX_SEARCH_FOCUS_EVENT));
}
