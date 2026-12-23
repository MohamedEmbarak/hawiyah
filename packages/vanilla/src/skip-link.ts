import { bindFragmentLink, createCleanup, hasText, type CleanupScope, type FragmentLink } from '@hawiyah/core/internal';
import { requireText, text } from './dom.js';
import { bindSettings } from './provider.js';

export interface SkipLinkController {
  /** Moves to the target as a plain activation would. False when the target does not exist. */
  activate(): boolean;
  destroy(): void;
}

// One binding per link: a skip link inside [data-hw="portal-header"] that also carries data-hw="skip-link"
// is bound once, and the binding is released when the last controller that holds it is destroyed.
interface Binding { link: FragmentLink; scope: CleanupScope; references: number }
const bindings = new WeakMap<HTMLAnchorElement, Binding>();

/** Binds an authored skip link (`a.hw-skip-link href="#main"`) as a packaged fragment link. The markup keeps
 * `#id`; on interaction the href resolves to the current document under any `<base href>`, and a plain
 * activation scrolls to the target without animation and moves focus to it. The link text is the application's: a link
 * without one shows `skipLabel` (data-hw-skip-label), which `enhance` can give. */
export function createSkipLink(link: HTMLAnchorElement): SkipLinkController {
  if (link.localName !== 'a') throw new Error('Hawiyah: createSkipLink requires an <a> element.');
  const held = bindings.get(link) ?? bind(link), scope = createCleanup();
  held.references++;
  scope.add(() => { if (--held.references === 0) { bindings.delete(link); held.scope.destroy(); } });
  return { activate: () => !scope.destroyed && held.link.activate(), destroy: () => scope.destroy() };
}

function bind(link: HTMLAnchorElement): Binding {
  const scope = createCleanup(), nodes = [...link.childNodes], write = bindSettings(scope, link, 'SkipLink');
  const binding: Binding = { link: bindFragmentLink(link), scope, references: 0 };
  scope.add(() => binding.link.destroy());
  if (!hasText(link.textContent) && !hasText(link.getAttribute('aria-label'))) {
    scope.add(() => link.replaceChildren(...nodes));
    write(() => { const label = text(link, 'skipLabel'); if (label !== undefined) link.textContent = label; else if (link.ownerDocument.defaultView) requireText('SkipLink', 'skipLabel', label); });
  }
  // Last, so that a link whose start fails is not held.
  bindings.set(link, binding);
  return binding;
}
