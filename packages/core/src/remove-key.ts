/**
 * Whether a key event on the remove button of a chip asks for the removal: Delete or Backspace, once for each key press.
 * A key that is held repeats, and by then the focus is on the next chip, which nobody meant. Keys with Ctrl, Meta or Alt
 * belong to the browser. The caller prevents the event and runs what a press runs; it asks nothing while the button is
 * disabled or its list is read-only.
 */
export function isRemoveKey(event: { key: string; repeat?: boolean; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): boolean {
  return (event.key === 'Delete' || event.key === 'Backspace') && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey;
}
