/** True while the user is typing into a field, when single-key shortcuts must stay out of the way. */
export function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement
    && (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName));
}

/** A plain key press a shortcut may take: no modifier, not typing, no dialog open over the page. */
export function isShortcutKey(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping(event.target)
    && document.querySelector('dialog[open]') === null;
}
