import { observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, getGroupControl, isDisabled, observeReadonlyChoice } from '@hawiyah/core/internal';
import { emit, eventElement, focusOn, readOnly, remember, text, validityMessage, ownItems, buttonType, blocked, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';
import { markFailedSubmission } from './failed-submission.js';

export interface ToggleGroupOptions {
  multiple?: boolean; name?: string; value?: string | readonly string[]; onValueChange?: (value: string | string[]) => void;
  /** A multiple group needs at least one option (data-hw-required="true"). The radios of a single group carry the native attribute. */
  required?: boolean;
  /** Custom validity message while a required multiple group has no option (data-hw-required-message). Required when required is set. */
  requiredMessage?: string;
}
export interface ToggleGroupController extends ValueController<string | string[]> { select(value: string): void }
export function createToggleGroup(root: HTMLElement, options: ToggleGroupOptions = {}): ToggleGroupController {
  const multiple = options.multiple ?? root.dataset.hwMultiple === 'true';
  const radios = ownItems<HTMLInputElement>(root, 'input[type="radio"]');
  const buttons = ownItems<HTMLElement>(root, 'button[data-hw-value]');
  const items = multiple ? buttons : radios;
  const scope = createCleanup();
  bindSettings(scope, root, 'ToggleGroup', () => validate());
  const originals = radios.map(input => input.checked);
  const originalReadOnly=radios.map(input=>input.readOnly);
  const originalAria=new Map(items.map(item=>[item,item.getAttribute('aria-disabled')])); const readonlyMarked=new Set<HTMLElement>();
  items.forEach(item=>remember(scope,item,['aria-disabled']));
  const guards=radios.map(observeReadonlyChoice);scope.add(()=>guards.forEach(guard=>guard.destroy()));
  scope.add(()=>radios.forEach((input,index)=>{input.readOnly=originalReadOnly[index]!;}));
  radios.forEach((input, index) => scope.add(() => { input.checked = originals[index]!; }));
  buttons.forEach(button => { remember(scope, button, ['aria-pressed']); buttonType(scope, button); });
  const itemValue = (item: HTMLElement) => multiple ? item.dataset.hwValue! : (item as HTMLInputElement).value;
  const allowed = new Set(items.map(itemValue));
  const source = options.value ?? (multiple ? buttons.filter(button => button.getAttribute('aria-pressed') === 'true').map(itemValue) : radios.find(input => input.checked)?.value ?? '');
  let values = (Array.isArray(source) ? [...source] : source ? [source as string] : []).filter(value => allowed.has(value));
  if (!multiple) values = values.slice(0, 1);
  const initial = [...values];
  const name = options.name ?? root.dataset.hwName; const hiddenValues = multiple && name ? root.ownerDocument.createElement('span') : undefined;
  if (hiddenValues) { hiddenValues.hidden = true; root.append(hiddenValues); scope.add(() => hiddenValues.remove()); }
  const getValue = (): string | string[] => multiple ? [...values] : values[0] ?? '';
  // A disabled option is not submitted; in a frozen group aria-disabled comes from the group, not from the option.
  const submits = (value: string) => { const item = items.find(item => itemValue(item) === value)!; return !(readOnly(root) ? item.matches(':disabled') || originalAria.get(item) === 'true' : isDisabled(item)); };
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
  const render = () => { items.forEach(item => { const frozen=readOnly(root) || !multiple && originalReadOnly[radios.indexOf(item as HTMLInputElement)]; if(!multiple)(item as HTMLInputElement).readOnly=Boolean(frozen); if(frozen){if(!readonlyMarked.has(item))originalAria.set(item,item.getAttribute('aria-disabled'));readonlyMarked.add(item);item.setAttribute('aria-disabled','true');}else if(readonlyMarked.delete(item)){if(originalAria.get(item)===null)item.removeAttribute('aria-disabled');else item.setAttribute('aria-disabled',originalAria.get(item)!);} if (multiple) item.setAttribute('aria-pressed', String(values.includes(itemValue(item)))); else (item as HTMLInputElement).checked = values.includes(itemValue(item)); }); if (hiddenValues) { hiddenValues.replaceChildren(); values.forEach(value => { const input = root.ownerDocument.createElement('input'); input.type = 'hidden'; input.name = name!; input.value = value; input.disabled = blocked(root) || !submits(value); hiddenValues.append(input); }); } guards.forEach(guard=>guard.refresh()); validate(); mark.refresh(); };
  const select = (value: string) => {
    const item = items.find(item => itemValue(item) === value);
    if (scope.destroyed || !item || blocked(root) || isDisabled(item) || readOnly(root)) { if (!scope.destroyed) render(); return; }
    const next = multiple ? values.includes(value) ? values.filter(current => current !== value) : [...values, value] : [value];
    if (next.length === values.length && next.every((entry, index) => entry === values[index])) return;
    values = next; render(); const result = getValue(); emit<'ToggleGroup'>(root, { value: result }); options.onValueChange?.(result);
  };
  scope.listen(root, multiple ? 'click' : 'change', event => {
    const item = eventElement(event)?.closest<HTMLElement>(multiple ? 'button[data-hw-value]' : 'input[type="radio"]');
    if (!item || !items.includes(item as HTMLInputElement & HTMLElement)) return;
    if (multiple) event.preventDefault(); select(itemValue(item));
  });
  if (!multiple) scope.listen(root, 'click', event => { if (blocked(root) || readOnly(root)) event.preventDefault(); });
  const mark = markFailedSubmission(root); scope.add(() => mark.destroy());
  const reset = observeFormReset(radios[0] ?? root, () => {
    if (scope.destroyed) return;
    const previous = values; values = [...initial]; render();
    if (!sameValue(previous, values)) { const result = getValue(); emit<'ToggleGroup'>(root, { value: result }); options.onValueChange?.(result); }
  });
  scope.add(() => reset.destroy());
  const ReadonlyObserver=root.ownerDocument.defaultView?.MutationObserver; if(ReadonlyObserver){const observer=new ReadonlyObserver(render);observer.observe(root,{attributes:true,attributeFilter:['data-hw-readonly','aria-readonly','data-hw-required']});scope.add(()=>observer.disconnect());}
  watchDisabled(scope, root, render); render(); return { get value() { return getValue(); }, select, focus: focusOn(scope, () => getGroupControl(root)), destroy: () => scope.destroy() };
}
