const DRAFT_PREFIX = "vmatch-draft-";

export function getDraft(conversationId: number): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(`${DRAFT_PREFIX}${conversationId}`) ?? "";
}

export function setDraft(conversationId: number, body: string): void {
  if (typeof window === "undefined") return;
  const key = `${DRAFT_PREFIX}${conversationId}`;
  if (body.trim()) {
    localStorage.setItem(key, body);
  } else {
    localStorage.removeItem(key);
  }
}

export function clearDraft(conversationId: number): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(`${DRAFT_PREFIX}${conversationId}`);
}
