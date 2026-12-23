import { observeFormReset, sameValue } from '@hawiyah/core';
import { bindTooltipBubble, createCleanup, getGroupControl, isDisabled, moveGroupFocus, observeReadonlyChoice, toggleOption } from '@hawiyah/core/internal';
import { bindChoiceAnswer } from './choice-answer.js';
import type { ChoiceAnswerOptions } from './choice-answer.js';
import { emit, eventElement, focusOn, readOnly, remember, text, validityMessage, ownItems, buttonType, blocked, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';
import { markFailedSubmission } from './failed-submission.js';

/** `clearLabel` and `clearedMessage` belong to a group with one choice. `requiredMessage` is required for a group with
 * several choices that needs one of them. */
export interface ToggleGroupOptions extends ChoiceAnswerOptions {
  multiple?: boolean; name?: string; value?: string | readonly string[]; onValueChange?: (value: string | string[]) => void;
  /** A multiple group needs at least one option (data-hw-required="true"). The radios of a single group carry the native attribute. */
  required?: boolean;
}
export interface ToggleGroupController extends ValueController<string | string[]> {
  /** Chooses an option as the reader does; with several choices it adds the option or takes it away. '' clears one choice. */
  select(value: string): void;
}
export function createToggleGroup(root: HTMLElement, options: ToggleGroupOptions = {}): ToggleGroupController {
  const multiple = options.multiple ?? root.dataset.hwMultiple === 'true';
  const radios = ownItems<HTMLInputElement>(root, 'input[type="radio"]');
  const buttons = ownItems<HTMLElement>(root, 'button[data-hw-value]');
  const items = multiple ? buttons : radios;
  const scope = createCleanup();
  bindSettings(scope, root, 'ToggleGroup', () => { validate(); answer?.refresh(); });
  const originals = radios.map(input => input.checked);
  const originalReadOnly = radios.map(input => input.readOnly);
  /** The element that is seen: the button, or the label around the radio button. */
  const segments = new Map(items.map(item => [item, multiple ? item : item.closest<HTMLElement>('label') ?? item]));
  // A server writes aria-disabled on every item of a read-only group. Which of them are unavailable is said by data-disabled then.
  const frozenByServer = readOnly(root) && items.every(item => item.getAttribute('aria-disabled') === 'true');
  const originalAria = new Map(items.map(item => [item, frozenByServer && segments.get(item)!.dataset.disabled !== 'true' ? null : item.getAttribute('aria-disabled')]));
  const readonlyMarked = new Set<HTMLElement>(frozenByServer ? items : []);
  items.forEach(item => remember(scope, item, ['aria-disabled']));
  segments.forEach(segment => remember(scope, segment, ['data-disabled', 'data-selected']));
  const guards = radios.map(observeReadonlyChoice); scope.add(() => guards.forEach(guard => guard.destroy()));
  scope.add(() => radios.forEach((input, index) => { input.readOnly = originalReadOnly[index]!; }));
  radios.forEach((input, index) => scope.add(() => { input.checked = originals[index]!; }));
  buttons.forEach(button => { remember(scope, button, ['aria-pressed']); buttonType(scope, button); });
  for (const bubble of ownItems(root, '.hw-tooltip')) if ([...segments.values()].includes(bubble.parentElement!)) { const binding = bindTooltipBubble(bubble); scope.add(() => binding.destroy()); }
  const itemValue = (item: HTMLElement) => multiple ? item.dataset.hwValue! : (item as HTMLInputElement).value;
  const allowed = new Set(items.map(itemValue));
  const source = options.value ?? (multiple ? buttons.filter(button => button.getAttribute('aria-pressed') === 'true').map(itemValue) : radios.find(input => input.checked)?.value ?? '');
  let values = (Array.isArray(source) ? [...source] : source ? [source as string] : []).filter(value => allowed.has(value));
  if (!multiple) values = values.slice(0, 1);
  const initial = [...values];
  const name = options.name ?? root.dataset.hwName; const hiddenValues = multiple && name ? root.ownerDocument.createElement('span') : undefined;
  if (hiddenValues) { hiddenValues.hidden = true; root.append(hiddenValues); scope.add(() => hiddenValues.remove()); }
  const getValue = (): string | string[] => multiple ? [...values] : values[0] ?? '';
  const report = () => { const value = getValue(); emit<'ToggleGroup'>(root, { value }); options.onValueChange?.(value); };
  // In a frozen group aria-disabled comes from the group, not from the option.
  const unavailable = (item: HTMLElement) => readOnly(root) ? item.matches(':disabled') || originalAria.get(item) === 'true' : isDisabled(item);
  // A disabled option is not submitted.
  const submits = (value: string) => !unavailable(items.find(item => itemValue(item) === value)!);
  // Toggle buttons take no part in constraint validation: this checkbox carries the constraint of a required multiple group.
  let constraint: HTMLInputElement | undefined;
  const validate = () => {
    const needed = multiple && (options.required ?? root.dataset.hwRequired === 'true');
    if (needed && !constraint) {
      constraint = root.ownerDocument.createElement('input'); constraint.type = 'checkbox'; constraint.className = 'hw-sr-only'; constraint.tabIndex = -1; constraint.setAttribute('aria-hidden', 'true');
      if (buttons[0]) buttons[0].before(constraint); else root.append(constraint);
      const added = constraint; scope.add(() => added.remove());
      scope.listen(added, 'focus', () => buttons.find(button => !isDisabled(button))?.focus());
    }
    if (!constraint) return;
    constraint.disabled = blocked(root);
    constraint.setCustomValidity(needed && !constraint.disabled && !values.some(submits) ? validityMessage('ToggleGroup', 'requiredMessage', text(root, 'requiredMessage', options.requiredMessage), 'multiple and required are set') : '');
  };
  const clear = () => { if (!values.length) return; values = []; render(); report(); };
  const answer = multiple ? undefined : bindChoiceAnswer(scope, root, radios, 'ToggleGroup', options, clear);
  const freeze = (item: HTMLElement, frozen: boolean) => {
    if (!multiple) (item as HTMLInputElement).readOnly = frozen;
    if (frozen) { if (!readonlyMarked.has(item)) originalAria.set(item, item.getAttribute('aria-disabled')); readonlyMarked.add(item); item.setAttribute('aria-disabled', 'true'); }
    else if (readonlyMarked.delete(item)) { const authored = originalAria.get(item); if (authored == null) item.removeAttribute('aria-disabled'); else item.setAttribute('aria-disabled', authored); }
  };
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const render = () => {
    items.forEach((item, index) => {
      freeze(item, readOnly(root) || !multiple && Boolean(originalReadOnly[index]));
      const chosen = values.includes(itemValue(item)), segment = segments.get(item)!;
      if (multiple) item.setAttribute('aria-pressed', String(chosen));
      // Said on the label too: not every browser can style it after the radio button in it.
      else { (item as HTMLInputElement).checked = chosen; if (chosen) segment.dataset.selected = 'true'; else delete segment.dataset.selected; }
      if (unavailable(item)) segment.dataset.disabled = 'true'; else delete segment.dataset.disabled;
    });
    if (hiddenValues) { hiddenValues.replaceChildren(); values.forEach(value => { const input = root.ownerDocument.createElement('input'); input.type = 'hidden'; input.name = name!; input.value = value; input.disabled = blocked(root) || !submits(value); hiddenValues.append(input); }); }
    guards.forEach(guard => guard.refresh()); validate(); answer?.refresh(); mark.refresh();
  };
  const select = (value: string) => {
    const item = items.find(item => itemValue(item) === value);
    if (scope.destroyed) return;
    if (blocked(root) || readOnly(root) || item && isDisabled(item)) { render(); return; }
    if (!item) { if (!multiple && value === '') clear(); else render(); return; }
    const next = multiple ? toggleOption(items.map(entry => ({ value: itemValue(entry), label: '' })), values, value, !values.includes(value)) : [value];
    if (sameValue(next, values)) return;
    values = next; render(); report();
  };
  scope.listen(root, multiple ? 'click' : 'change', event => {
    const item = eventElement(event)?.closest<HTMLElement>(multiple ? 'button[data-hw-value]' : 'input[type="radio"]');
    if (!item || !items.includes(item as HTMLInputElement & HTMLElement)) return;
    if (multiple) event.preventDefault(); select(itemValue(item));
  });
  if (multiple) scope.listen(root, 'keydown', event => moveGroupFocus(event as KeyboardEvent, buttons));
  else scope.listen(root, 'click', event => { if (blocked(root) || readOnly(root)) event.preventDefault(); });
  const reset = observeFormReset(radios[0] ?? root, () => {
    if (scope.destroyed) return;
    const previous = values; values = [...initial]; render();
    if (!sameValue(previous, values)) report();
  });
  scope.add(() => reset.destroy());
  const ReadonlyObserver = root.ownerDocument.defaultView?.MutationObserver; if (ReadonlyObserver) { const observer = new ReadonlyObserver(render); observer.observe(root, {attributes: true, attributeFilter: ['data-hw-readonly', 'aria-readonly', 'data-hw-required']}); scope.add(() => observer.disconnect()); }
  watchDisabled(scope, root, render); render(); return { get value() { return getValue(); }, select, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}
