import { filterOptions, observeFieldValue, observeFormReset, sameValue } from '@hawiyah/core';
import { createCleanup, isDisabled, observeFailedSubmission, setOwnValidity } from '@hawiyah/core/internal';
import { emit, eventElement, focusOn, keywords, readOnly, remember, rememberValidity, required, requireText, templated, text, validityMessage } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';

export interface MultiSelectOptions {
  required?: boolean; onValueChange?: (values: string[]) => void;
  /** Custom validity message while a required multi-select has no selection (data-hw-required-message). Required when required is set. */
  requiredMessage?: string;
  /** Live-region text with the number of rows shown after the reader filters (data-hw-results-message="{count} …"). Required. */
  getResultsMessage?: string | ((count: number) => string);
  /** Text of an authored [data-hw-selected-status] element with the number of selected options (data-hw-selected-message="{count} …"). Optional. */
  getSelectedMessage?: string | ((count: number) => string);
}
export type MultiSelectController = ValueController<string[]>;
export function createMultiSelect(root: HTMLElement, options: MultiSelectOptions = {}): MultiSelectController {
  const search = required<HTMLInputElement>(root, '[data-hw-multiselect-search]');
  const items = [...root.querySelectorAll<HTMLElement>('[data-hw-option]')];
  const inputs = items.map(item => required<HTMLInputElement>(item, 'input[type="checkbox"]'));
  const scope = createCleanup();
  bindSettings(scope, root, 'MultiSelect', () => filter(!!liveStatus.textContent));
  let status = root.querySelector<HTMLElement>('[data-hw-status]');
  if (!status) {
    status = root.ownerDocument.createElement('span'); status.className = 'hw-sr-only'; status.dataset.hwStatus = ''; root.append(status);
    const generated = status; scope.add(() => generated.remove());
  } else { const authored = status; const originalStatus = authored.textContent; scope.add(() => { authored.textContent = originalStatus; }); }
  const liveStatus = status;
  remember(scope, liveStatus, ['role', 'aria-live', 'aria-atomic']); liveStatus.setAttribute('role', 'status'); liveStatus.setAttribute('aria-live', 'polite'); liveStatus.setAttribute('aria-atomic', 'true');
  const selectedStatus = root.querySelector<HTMLElement>('[data-hw-selected-status]'); const originalSelected = selectedStatus?.textContent;
  if (selectedStatus) scope.add(() => { selectedStatus.textContent = originalSelected ?? ''; });
  const presence = observeFieldValue(search); scope.add(() => presence.destroy());
  items.forEach(item => remember(scope, item, ['hidden']));
  const originalQuery = search.value; scope.add(() => { search.value = originalQuery; });
  const originalDisabled = inputs.map(input => input.getAttribute('aria-disabled'));
  remember(scope, search, ['aria-required', 'aria-invalid']); remember(scope, root, ['aria-invalid']); inputs.forEach(input => remember(scope, input, ['aria-disabled']));
  rememberValidity(scope, search);
  // A failed submission marks the filter input and the root invalid until a selection makes it valid or the form resets.
  const authoredInvalid = [search.getAttribute('aria-invalid'), root.getAttribute('aria-invalid')] as const; let failed = false;
  const applyInvalid = () => [search, root].forEach((element, index) => { const authored = authoredInvalid[index]; if (failed) element.setAttribute('aria-invalid', 'true'); else if (authored == null) element.removeAttribute('aria-invalid'); else element.setAttribute('aria-invalid', authored); });
  const values = () => inputs.filter(input => input.checked && !input.matches(':disabled')).map(input => input.value);
  const selectedMessage = templated(root, 'getSelectedMessage', options.getSelectedMessage, (count: number) => ({ count }));
  const showSelected = () => { if (!selectedStatus) return; const message = selectedMessage(values().length); if (message !== undefined) selectedStatus.textContent = message; };
  const validate = () => {
    const requiredSelection = options.required ?? root.dataset.hwRequired === 'true';
    if (requiredSelection) search.setAttribute('aria-required', 'true'); else search.removeAttribute('aria-required');
    inputs.forEach((input, index) => { const value = readOnly(root) ? 'true' : originalDisabled[index]; if (value != null) input.setAttribute('aria-disabled', value); else input.removeAttribute('aria-disabled'); });
    setOwnValidity(search, requiredSelection && !isDisabled(search) && !values().length ? validityMessage('MultiSelect', 'requiredMessage', text(root, 'requiredMessage', options.requiredMessage), 'required is set') : '');
    if (failed && search.validity.valid) { failed = false; applyInvalid(); }
  };
  let selected = inputs.map(input => input.checked); let lastValue = values();
  const resultsMessage = templated(root, 'getResultsMessage', options.getResultsMessage, (count: number) => ({ count }));
  requireText('MultiSelect', 'getResultsMessage', text(root, 'getResultsMessage', options.getResultsMessage));
  if (options.required ?? root.dataset.hwRequired === 'true') requireText('MultiSelect', 'requiredMessage', text(root, 'requiredMessage', options.requiredMessage), 'required is set');
  const filter = (announce = false) => {
    // Each option matches its text or its data-hw-keywords, as filterOptions does in the framework adapters.
    let count = 0; items.forEach(item => { item.hidden = !filterOptions([{ value: '', label: item.textContent || '', keywords: keywords(item) }], search.value).length; if (!item.hidden) count++; });
    if (announce) { const message = resultsMessage(count); liveStatus.textContent = requireText('MultiSelect', 'getResultsMessage', message) ? message! : ''; }
    validate();
  };
  scope.listen(search, 'input', () => filter(true));
  // The whole group: a choice, which can make the filter input valid, happens beside it.
  const submission = observeFailedSubmission(root, next => { failed = next; applyInvalid(); }); scope.add(() => submission.destroy());
  scope.listen(root, 'click', event => { const target = eventElement(event); if (readOnly(root) && target?.matches('input[type="checkbox"], label')) event.preventDefault(); });
  scope.listen(root, 'change', event => { const index = inputs.indexOf(event.target as HTMLInputElement); if (index < 0) return; if (readOnly(root) || isDisabled(inputs[index]!)) { inputs[index]!.checked = selected[index]!; return; } selected = inputs.map(input => input.checked); validate(); showSelected(); const value = values(); lastValue = value; emit(root, { value }); options.onValueChange?.(value); });
  const reset = observeFormReset(search, () => {
    if (scope.destroyed) return;
    selected = inputs.map(input => input.checked); search.value = ''; presence.refresh(); liveStatus.textContent = ''; failed = false; applyInvalid(); filter(); showSelected();
    const value = values(); if (!sameValue(lastValue, value)) { lastValue = value; emit(root, { value }); options.onValueChange?.(value); }
  });
  scope.add(() => reset.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(validate);
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['disabled', 'data-hw-required', 'data-hw-readonly', 'aria-readonly'] });
    for (let parent = root.parentElement; parent; parent = parent.parentElement) if (parent.tagName === 'FIELDSET') observer.observe(parent, { attributes: true, attributeFilter: ['disabled'] });
    scope.add(() => observer.disconnect());
  }
  filter(); showSelected(); return { get value() { return values(); }, focus: focusOn(scope, () => search), destroy: () => scope.destroy() };
}
