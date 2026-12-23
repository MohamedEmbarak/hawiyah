import { warnInDevelopment } from './text.js';

/** The region of a Card that opens. */
export interface CardDetails {
  /** Shows the state of the card. Nothing happens when the region has it already, so an adapter calls it after every render. */
  set(expanded: boolean, disabled: boolean): void;
  destroy(): void;
}

/** The adapters own the markup and the state. After mount this helper owns `hidden` of the region, because the region stays
 * on the page while it closes: the height moves with the tokens of Collapsible, or not at all when the reader asked for less
 * motion. A closed region is `hidden="until-found"`, so the search of the browser finds its text and opens it, which
 * `onFound` reports; a browser that does not know the value hides the region. The region of a disabled card is not found. */
export function createCardDetails(button: HTMLElement, region: HTMLElement, onFound: () => void): CardDetails {
  const view = region.ownerDocument.defaultView;
  const authored = { hidden: region.getAttribute('hidden'), inert: region.hasAttribute('inert'), overflow: region.style.overflow };
  let state: { expanded: boolean; disabled: boolean } | undefined;
  let animation: Animation | undefined;
  /** What the region is without motion. */
  const rest = () => {
    if (animation) { animation.onfinish = null; animation.cancel(); animation = undefined; }
    region.style.overflow = authored.overflow;
    region.toggleAttribute('inert', authored.inert);
    if (state!.expanded) region.removeAttribute('hidden'); else region.setAttribute('hidden', state!.disabled ? '' : 'until-found');
  };
  /** The box as it is painted now, also in the middle of a motion. */
  const box = (): Keyframe => {
    const { marginTop, paddingTop, paddingBottom } = view!.getComputedStyle(region);
    return { boxSizing: 'border-box', height: `${region.getBoundingClientRect().height}px`, marginTop, paddingTop, paddingBottom };
  };
  const move = () => {
    const style = view?.getComputedStyle?.(region), token = style?.getPropertyValue('--hw-duration-accordion').trim() ?? '';
    const duration = Number.parseFloat(token) * (token.endsWith('ms') ? 1 : 1000) || 0;
    if (duration <= 0 || typeof region.animate !== 'function' || view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { rest(); return; }
    const from = box(); rest(); const to = box();
    region.removeAttribute('hidden'); region.style.overflow = 'hidden';
    // What is on its way out takes no focus any more.
    if (!state!.expanded) region.setAttribute('inert', '');
    try {
      animation = region.animate([from, to], { duration, easing: style!.getPropertyValue('--hw-ease-accordion').trim() || 'ease-in-out' });
      animation.onfinish = rest;
    } catch { rest(); } // An easing of the application that the browser cannot read.
  };
  // The browser shows the region right after this event and scrolls to the text, so there is no motion.
  const found = () => { state = { expanded: true, disabled: state?.disabled ?? false }; rest(); onFound(); };
  region.addEventListener('beforematch', found);
  return {
    set(expanded, disabled) {
      const before = state;
      if (before?.expanded === expanded && before.disabled === disabled) return;
      state = { expanded, disabled };
      if (before && before.expanded === expanded) { if (!animation) rest(); return; }
      if (!before) { rest(); return; }
      if (!expanded && region.contains((region.getRootNode() as Document | ShadowRoot).activeElement)) button.focus({ preventScroll: true });
      move();
    },
    destroy() {
      region.removeEventListener('beforematch', found);
      if (!state) return;
      rest();
      if (authored.hidden === null) region.removeAttribute('hidden'); else region.setAttribute('hidden', authored.hidden);
    },
  };
}

/** Where `focus()` of a card goes: to its link or, in a card that opens, to its button; nowhere while that is out of the tab
 * order; without either to the card itself, which the application can have made focusable. */
export function getCardControl(root: HTMLElement): HTMLElement | undefined {
  const control = [...root.querySelectorAll<HTMLElement>('.hw-card-link, .hw-card-expand > button')].find(node => node.closest('.hw-card') === root);
  return !control ? root : control.tabIndex < 0 ? undefined : control;
}

/** Reports in development what a card cannot do with the properties it was given. `named` says whether its link has a text or
 * a name of the application. */
export function checkCard(component: string, { href, named, details }: { href: boolean; named: boolean; details: boolean }): void {
  if (!href) return;
  if (details) warnInDevelopment(`${component}\u0000details`, `Hawiyah: ${component} has "href" and "details". A card is one link or it opens, so the link is kept and the details are not shown.`);
  if (!named) warnInDevelopment(`${component}\u0000title`, `Hawiyah: ${component} has "href" but no "title", so its link is read with everything that the card says. Give it a "title".`);
}
