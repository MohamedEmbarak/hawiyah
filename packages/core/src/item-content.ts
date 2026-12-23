// Own content of an entry (CONTRACT.md "Item content"): an option, a menu item, a tab or a link is one control.
import { focusableElements } from './control-focus.js';
import { development, warnInDevelopment } from './text.js';

/** Reports in development a control inside an entry that is a control itself, such as a button in an option: the keyboard
 * and assistive technology do not reach it there. Call it with the entries once they are drawn. A production build looks
 * at nothing. */
export function checkItemContent(component: string, entries: Iterable<Element | null | undefined>): void {
  if (!development()) return;
  for (const entry of entries) {
    const control = entry?.querySelector(focusableElements);
    if (control) warnInDevelopment(`${component}\u0000item-content\u0000${control.localName}`, `Hawiyah: ${component} has a "${control.localName}" inside "${(entry!.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)}". An option, a menu item, a tab or a link is one control, so the keyboard and a screen reader do not reach another one in it. Place it beside the entry.`);
  }
}
