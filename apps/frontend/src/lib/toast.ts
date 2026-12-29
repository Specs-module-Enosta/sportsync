export const TOAST_EVENT = "sportsync:toast";

export function showToast(message: string) {
  const text = message.trim();
  if (!text || typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: text }));
}
