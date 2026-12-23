/**
 * A one-time message from one screen to the next ("Changes saved"). The sender sets it before going
 * back; the screen that comes into view takes it, so it shows once.
 */
let message: string | null = null;

export function setFlash(next: string): void {
  message = next;
}

export function takeFlash(): string | null {
  const current = message;
  message = null;
  return current;
}
