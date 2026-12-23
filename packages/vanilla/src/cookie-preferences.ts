import { observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, getCookieSelection, isDisabled, observeReadonlyChoice } from '@hawiyah/core/internal';
import { createConsentFlow } from './consent-flow.js';
import type { ConsentFlowController, ConsentFlowOptions } from './consent-flow.js';
import { blocked, buttonType, emit, eventElement, ownItems, remember } from './dom.js';

export interface CookiePreferencesOptions extends ConsentFlowOptions {
  /** The ids of the categories that are on at the start, else as authored. The required ones are always on. */
  selected?: readonly string[];
  onSelectedChange?: (selected: string[]) => void;
  /** The reader pressed one of the buttons: the categories that are on from now on. */
  onSave?: (selected: string[]) => void;
}
export interface CookiePreferencesController extends ConsentFlowController {
  readonly selected: string[];
  setSelected(selected: readonly string[]): void;
  /** Does what a button does: "confirm" saves the present choice, "reject" leaves only the required categories on, "accept" switches every one on. */
  save(kind: 'confirm' | 'reject' | 'accept'): void;
}
/** Enhances an authored region. Each category is a switch, `input[data-hw-category]` with its id, and a required one has the
 * attribute `readonly`. The buttons are [data-hw-save="confirm"], "reject" and "accept". A choice is reported and nothing is
 * stored; then the settings stay as they are, or the region shows its .hw-cookie-consent-message until the reader hides it or
 * takes the choice back. */
export function createCookiePreferences(root: HTMLElement, options: CookiePreferencesOptions = {}): CookiePreferencesController {
  const scope = createCleanup();
  const switches = ownItems<HTMLInputElement>(root, 'input[data-hw-category]'), buttons = ownItems<HTMLElement>(root, '[data-hw-save]');
  for (const button of [...buttons, ...ownItems<HTMLElement>(root, '[data-hw-consent-hide], [data-hw-consent-undo]')]) buttonType(scope, button);
  const categories = switches.map(input => ({ id: input.dataset.hwCategory!, label: '', required: input.readOnly }));
  const guards = switches.map(input => { remember(scope, input, ['aria-disabled', 'readonly']); return observeReadonlyChoice(input); }); scope.add(() => guards.forEach(guard => guard.destroy()));
  let selected = getCookieSelection(categories, options.selected ?? switches.filter(input => input.checked).map(input => input.dataset.hwCategory!)), before: readonly string[] = selected;
  const show = () => switches.forEach((input, index) => { input.checked = selected.includes(categories[index]!.id); guards[index]!.refresh(); });
  const select = (ids: readonly string[]) => {
    const next = getCookieSelection(categories, ids), changed = !sameValue(next, selected);
    selected = next; show();
    if (changed) { emit<'CookiePreferences'>(root, { selected: [...selected] }); options.onSelectedChange?.([...selected]); }
  };
  const flow = createConsentFlow(scope, root, 'CookiePreferences', options, {
    choices: buttons, stays: true, restore: () => select(before),
    // A required category keeps its place for Tab and says why it cannot be changed; the others wait while the choice is being saved.
    saving: saving => switches.forEach((input, index) => { input.readOnly = saving || categories[index]!.required; if (input.readOnly) input.setAttribute('aria-disabled', 'true'); else input.removeAttribute('aria-disabled'); }),
  });
  const save = (kind: string | undefined, button = buttons.find(item => item.dataset.hwSave === kind)) => {
    if (scope.destroyed || blocked(root) || (kind !== 'confirm' && kind !== 'reject' && kind !== 'accept')) return;
    flow.choose(button, () => {
      before = selected; select(kind === 'confirm' ? selected : kind === 'reject' ? [] : categories.map(({ id }) => id));
      emit<'CookiePreferences'>(root, { save: [...selected] }); options.onSave?.([...selected]);
    });
  };
  scope.listen(root, 'change', event => {
    const input = event.target as HTMLInputElement; if (!switches.includes(input)) return;
    if (input.readOnly || blocked(root)) { show(); return; }
    const id = input.dataset.hwCategory!; select(input.checked ? [...selected, id] : selected.filter(other => other !== id));
  });
  scope.listen(root, 'click', event => { const button = eventElement(event)?.closest<HTMLElement>('[data-hw-save]'); if (button && buttons.includes(button) && !isDisabled(button)) { event.preventDefault(); save(button.dataset.hwSave, button); } });
  // The browser gives the switches of a form back their authored state; the choice stays.
  const resets = observeFormReset(root, show); scope.add(() => resets.destroy());
  show();
  return {
    get open() { return flow.open; }, setOpen: flow.setOpen, get status() { return flow.status; }, setStatus: flow.setStatus,
    get selected() { return [...selected]; }, setSelected: ids => { if (!scope.destroyed) select(ids); }, save: kind => save(kind), destroy: () => scope.destroy(),
  };
}
