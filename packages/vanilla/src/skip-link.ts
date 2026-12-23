import { bindFragmentLink, createCleanup, hasText, type CleanupScope, type FragmentLink } from '@hawiyah/core/internal';
import { requireText, text } from './dom.js';
import { bindSettings, componentOf } from './provider.js';

export interface SkipLinkController {
  /** Moves to the target as a plain activation would. False when the target does not exist. */
  activate(): boolean;
  destroy(): void;
}

// One binding per link: a skip link inside [data-hw="portal-header"] that also carries data-hw="skip-link"
// is bound once, and the binding is released when the last controller that holds it is destroyed.
const bindings = new WeakMap<HTMLAnchorElement, { binding: FragmentLink; scope: CleanupScope; references: number }>();

/** Binds an authored skip link (`a.hw-skip-link href="#main"`) as a packaged fragment link. The markup keeps
 * `#id`; on interaction the href resolves to the current document under any `<base href>`, and a plain
 * activation scrolls to the target without animation and moves focus to it. The link text is the application's: a link
 * without one shows `skipLabel` (data-hw-skip-label), which `enhance` can give. */
export function createSkipLink(link: HTMLAnchorElement): SkipLinkController {
  if (link.localName !== 'a') throw new Error('Hawiyah: createSkipLink requires an <a> element.');
  let entry = bindings.get(link);
  if (entry) entry.references++;
  else {
    // The skip link of a portal header belongs to it, as in the other adapters.
    const component = link.parentElement && componentOf(link.parentElement) === 'PortalHeader' ? 'PortalHeader' : 'SkipLink';
    const scope = createCleanup(), nodes = [...link.childNodes], write = bindSettings(scope, link, component);
    entry = { binding: bindFragmentLink(link), scope, references: 1 }; bindings.set(link, entry);
    // Before the text, so that a link whose text cannot be read is not held.
    const { binding } = entry; scope.add(() => { bindings.delete(link); binding.destroy(); });
    if (!hasText(link.textContent) && !hasText(link.getAttribute('aria-label'))) {
      scope.add(() => link.replaceChildren(...nodes));
      write(() => {
        const label = text(link, 'skipLabel'); link.replaceChildren(...label === undefined ? nodes : [label]);
        if (label === undefined && link.ownerDocument.defaultView) requireText(component, 'skipLabel', label);
      });
    }
  }
  const held = entry, scope = createCleanup();
  scope.add(() => { if (--held.references === 0) held.scope.destroy(); });
  return { activate: () => !scope.destroyed && held.binding.activate(), destroy: () => scope.destroy() };
}
