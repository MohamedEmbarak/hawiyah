// The keys that `aria-keyshortcuts` names: "F8", "Alt+T", or several of them with a space between.

const MODIFIERS = [['alt', 'altKey'], ['control', 'ctrlKey'], ['meta', 'metaKey'], ['shift', 'shiftKey']] as const;
/** Two keys have a name of their own there, because their character separates the names. */
const NAMED: Record<string, string> = { space: ' ', plus: '+' };
const EDITABLE = 'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"]), select, textarea, [contenteditable]:not([contenteditable="false"])';

function isPressed(event: KeyboardEvent, keys: string): boolean {
  const names = keys.toLowerCase().split('+'); const name = names.pop()!; const key = NAMED[name] ?? name;
  // An Arabic keyboard, and Option on a Mac, write another character with the key that carries this letter.
  const known = event.key.toLowerCase() === key || key.length === 1 && !/^[ -~]$/.test(event.key) && event.code.toLowerCase() === `${/\d/.test(key) ? 'digit' : 'key'}${key}`;
  // Some keyboards need Shift for a digit or a sign.
  return known && MODIFIERS.every(([modifier, property]) => event[property] === names.includes(modifier) || modifier === 'shift' && key.length === 1 && !/[a-z]/.test(key));
}

/** Whether a key event is one of the `shortcuts`. It is none while a text is composed, while the key is held down, or when
 * something else has used it already. A character without a modifier belongs to the field that has the focus. */
export function isShortcut(event: KeyboardEvent, shortcuts: string): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing) return false;
  const writes = event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey && (event.target as Element).closest?.(EDITABLE);
  return !writes && shortcuts.split(/\s+/).some(keys => keys !== '' && isPressed(event, keys));
}
