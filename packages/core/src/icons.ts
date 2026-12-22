// What the icon of every adapter shares: its name, its direction and the development check of its artwork.
import { directionalIcons } from './icon-names.js';
import type { PackagedIconName } from './icon-names.js';
import { development, warnInDevelopment } from './text.js';

/** The name of an icon, as `data-icon` takes it. An editor offers the packaged names. Any other text is accepted for an
 * icon of the application: a class or an attribute rule that sets `--hw-icon-image`. */
export type IconName = PackagedIconName | (string & {});

/** Whether an icon turns with the direction of the page. Without the word of the application the arrows do that point to
 * the left, to the right or out of the page. */
export function isDirectionalIcon(name: string, directional?: boolean): boolean {
  return directional ?? directionalIcons.includes(name);
}

/** The names that were looked at, for each page: a page shows many icons with few names. */
const looked = new WeakMap<Document, Set<string>>();
/** How long a stylesheet may still be on its way after the page has loaded, as in a development server. */
const STYLES_DELAY = 1000;

/** Development only: says once that an icon has no artwork, or that the page has no stylesheet for icons. An adapter
 * calls it after mounting and after each change of the name. */
export function checkIcon(component: string, icon: Element | null | undefined): void {
  const page = icon?.ownerDocument, view = page?.defaultView;
  if (!icon?.isConnected || !page || !view || !development()) return;
  const name = icon.getAttribute('data-icon') ?? '', names = looked.get(page) ?? new Set<string>();
  looked.set(page, names);
  // A page without a width is not laid out, as in a unit test, and says nothing about the styles of the application.
  if (names.has(name) || !page.documentElement.clientWidth) return;
  names.add(name);
  const style = view.getComputedStyle(icon), drawn = () => Boolean(style.getPropertyValue('--hw-icon-image').trim());
  if (drawn()) return;
  const look = () => view.setTimeout(() => {
    names.delete(name);
    // An icon that is gone, or has another name by now, says nothing about this one.
    if (!icon.isConnected || icon.getAttribute('data-icon') !== name || drawn()) return;
    // Every rule for .hw-icon writes this value, and nothing else on a page is likely to.
    if ((style.getPropertyValue('mask-repeat') || style.getPropertyValue('-webkit-mask-repeat')).includes('no-repeat'))
      warnInDevelopment(`icon\u0000${name}`, `Hawiyah: ${component} has no artwork for "${name}". Use a packaged name, which the type IconName lists, or set --hw-icon-image for this name in a CSS rule of the application.`);
    else warnInDevelopment('icon styles', `Hawiyah: ${component} finds no styles for icons on this page, so none is drawn. Import @hawiyah/styles/styles.css once in the application.`);
  }, STYLES_DELAY);
  if (page.readyState === 'complete') look(); else view.addEventListener('load', look, { once: true });
}
