import { createCardDetails, createCleanup, hasText } from '@hawiyah/core/internal';
import { blocked, buttonType, emit, ensureId, focusOn, named, remember, required, requireText, text, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import type { FocusableController } from './value-controller.js';

/** Both texts are required. They fall back to `data-hw-*` attributes on the card, and the text of the state that the page
 * starts with to the authored button. */
export interface CardOptions {
  /** Text of the button while the details are closed (data-hw-expand-label). */
  expandLabel?: string;
  /** Text of the button while the details are open (data-hw-collapse-label). */
  collapseLabel?: string;
  onExpandedChange?: (expanded: boolean) => void;
}
export interface CardController extends FocusableController { readonly expanded: boolean; setExpanded(expanded: boolean): void; destroy(): void }

/** Enhances an authored article.hw-card with a part that opens: a button in .hw-card-expand and the region .hw-card-details.
 * The card starts closed, or open when the button says aria-expanded="true". */
export function createCard(root: HTMLElement, options: CardOptions = {}): CardController {
  const button = required<HTMLButtonElement>(root, '.hw-card-expand > button'), region = required<HTMLElement>(root, '.hw-card-details');
  const holder = button.parentElement!, title = root.querySelector<HTMLElement>('.hw-card-title'), authored = [...button.childNodes], written = button.textContent!.trim();
  const scope = createCleanup();
  const started = button.getAttribute('aria-expanded') === 'true';
  let expanded = started;
  remember(scope, button, ['aria-expanded', 'aria-controls', 'aria-labelledby']); remember(scope, holder, ['hidden']); buttonType(scope, button);
  scope.add(() => button.replaceChildren(...authored));
  button.setAttribute('aria-controls', ensureId(scope, region, 'card'));
  if (title && !named(button)) button.setAttribute('aria-labelledby', `${ensureId(scope, button, 'card')} ${ensureId(scope, title, 'card')}`);
  const details = createCardDetails(button, region, () => change(true));
  scope.add(() => details.destroy());
  const label = (name: 'expandLabel' | 'collapseLabel') => {
    const value = text(root, name, options[name]) ?? ((name === 'collapseLabel') === started ? written : undefined);
    return requireText('Card', name, value) ? value : undefined;
  };
  const render = () => {
    // Both texts are asked for at once. Without them there is no button, and the part is open.
    const more = label('expandLabel'), less = label('collapseLabel'), present = hasText(more) && hasText(less);
    holder.hidden = !present;
    if (present) button.textContent = expanded ? less! : more!;
    button.setAttribute('aria-expanded', String(expanded));
    details.set(expanded || !present, unavailable());
  };
  const unavailable = () => blocked(button) || root.dataset.disabled === 'true';
  const change = (next: boolean) => {
    if (scope.destroyed || next === expanded) return;
    expanded = next; render(); emit<'Card'>(root, { expanded }); options.onExpandedChange?.(expanded);
  };
  bindSettings(scope, root, 'Card', render);
  watchDisabled(scope, button, render);
  render();
  scope.listen(button, 'click', () => { if (!unavailable()) change(!expanded); });
  return { get expanded() { return expanded; }, setExpanded: change, focus: focusOn(scope, () => button), destroy: () => scope.destroy() };
}
