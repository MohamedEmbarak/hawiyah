import { normalizeSearch, observeFieldValue, observeFormReset, prepareRemovalFocus, sameValue } from '@hawiyah/core';
import { createCleanup, isDisabled, observeFailedSubmission, setOwnValidity } from '@hawiyah/core/internal';
import { emit, eventElement, focusOn, readOnly, remember, rememberValidity, required, requireText, templated, text, validityMessage, writeText } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';

export interface TagInputOptions {
  value?: readonly string[]; name?: string; onValueChange?: (values: string[]) => void;
  /** Accessible name of a tag's remove button (data-hw-remove-label="… {tag}", or {label} as in the other components). Required. */
  getRemoveLabel?: string | ((tag: string) => string);
  /** Custom validity message while a required tag input is empty (data-hw-required-message). Required when the input is required. */
  requiredMessage?: string;
}
export interface TagInputController extends ValueController<string[]> { add(value: string): void; remove(value: string): void }
export function createTagInput(root: HTMLElement, options: TagInputOptions = {}): TagInputController {
  const input = required<HTMLInputElement>(root, '[data-hw-tag-input]');
  const host = required<HTMLElement>(root, '[data-hw-tags]');
  const source: unknown = options.value ?? JSON.parse(root.dataset.hwValue || '[]');
  if (!Array.isArray(source) || source.some(value => typeof value !== 'string')) throw new TypeError('Hawiyah: tag values must be a string array.');
  const initial = [...new Set((source as string[]).map(value => value.trim()).filter(Boolean))];
  let value = [...initial]; let composing = false;
  const scope = createCleanup(); const children = [...host.childNodes]; const originalInput = input.value;
  bindSettings(scope, root, 'TagInput', () => render());
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  const requiredValue = input.required;
  const name = options.name ?? root.dataset.hwName ?? input.name;
  remember(scope, host, ['role']); remember(scope, input, ['name', 'required', 'aria-required', 'aria-invalid']);
  scope.add(() => { host.replaceChildren(...children); input.value = originalInput; });
  rememberValidity(scope, input);
  host.setAttribute('role', 'list'); host.replaceChildren(); input.removeAttribute('name'); input.required = false; if (requiredValue) input.setAttribute('aria-required', 'true');
  const removeLabel = templated(root, 'getRemoveLabel', options.getRemoveLabel, (tag: string) => ({ label: tag, tag }));
  requireText('TagInput', 'getRemoveLabel', text(root, 'getRemoveLabel', options.getRemoveLabel));
  if (requiredValue) requireText('TagInput', 'requiredMessage', text(root, 'requiredMessage', options.requiredMessage), 'required is set');
  // A failed submission marks the input invalid until its validity is valid again or the form resets.
  const authoredInvalid = input.getAttribute('aria-invalid'); let failed = false;
  const applyInvalid = () => { if (failed) input.setAttribute('aria-invalid', 'true'); else if (authoredInvalid === null) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', authoredInvalid); };
  // Chips are kept per tag, so a removal leaves the other remove buttons (and focus on them) in place.
  const chipElement = host.localName === 'ul' || host.localName === 'ol' ? 'li' : 'span';
  const chips = new Map<string, { chip: HTMLElement; remove: HTMLButtonElement; hidden?: HTMLInputElement }>();
  const chipFor = (tag: string) => {
    const existing = chips.get(tag); if (existing) return existing;
    const document = root.ownerDocument; const chip = document.createElement(chipElement); chip.className = 'hw-chip'; if (chipElement === 'span') chip.setAttribute('role', 'listitem'); chip.append(document.createTextNode(tag));
    const remove = document.createElement('button'); remove.type = 'button';
    const glyph = document.createElement('span'); glyph.className = 'hw-icon'; glyph.dataset.icon = 'cancel-01'; glyph.dataset.size = 'md'; glyph.setAttribute('aria-hidden', 'true'); remove.append(glyph); chip.append(remove);
    let hidden: HTMLInputElement | undefined;
    if (name) { hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = name; hidden.value = tag; const form = input.getAttribute('form'); if (form) hidden.setAttribute('form', form); chip.append(hidden); }
    const entry = { chip, remove, hidden }; chips.set(tag, entry); return entry;
  };
  const render = () => {
    presence.refresh();
    const controlDisabled = input.disabled || input.getAttribute('aria-disabled') === 'true';
    const fieldsetDisabled = input.matches(':disabled');
    const syncDisabled = (peer: HTMLInputElement | HTMLButtonElement) => {
      // Controls in the same disabled fieldset already inherit its state synchronously.
      peer.disabled = controlDisabled || (fieldsetDisabled && !peer.matches(':disabled'));
    };
    for (const tag of [...chips.keys()]) if (!value.includes(tag)) chips.delete(tag);
    value.forEach((tag, index) => {
      const { chip, remove, hidden } = chipFor(tag);
      if (host.children[index] !== chip) host.insertBefore(chip, host.children[index] ?? null);
      remove.dataset.hwRemoveTag = String(index);
      writeText(remove, 'aria-label', 'TagInput', 'getRemoveLabel', removeLabel(tag));
      syncDisabled(remove); if (readOnly(root, input)) remove.disabled = true;
      if (hidden) syncDisabled(hidden);
    });
    while (host.children.length > value.length) host.lastElementChild!.remove();
    setOwnValidity(input, requiredValue && !value.length && input.getAttribute('aria-disabled') !== 'true' ? validityMessage('TagInput', 'requiredMessage', text(root, 'requiredMessage', options.requiredMessage), 'required is set') : '');
    if (failed && input.validity.valid) { failed = false; applyInvalid(); }
  };
  const notify = () => { render(); emit(root, { value: [...value] }); options.onValueChange?.([...value]); };
  const add = (tag: string) => { if (scope.destroyed || isDisabled(input) || readOnly(root, input)) return; const next = tag.trim(); if (!next || value.some(existing => normalizeSearch(existing) === normalizeSearch(next))) return; value.push(next); input.value = ''; notify(); };
  const removeTag = (tag: string, button?: HTMLElement) => {
    if (scope.destroyed || isDisabled(input) || readOnly(root, input)) return; const index = value.indexOf(tag); if (index < 0) return;
    // A remove button hands focus to its neighbour's button, else to the text input.
    const restore = button ? prepareRemovalFocus(root, button, { item: '.hw-chip', control: 'button', fallback: input }) : undefined;
    value.splice(index, 1); notify(); if (restore) restore(); else input.focus();
  };
  const remove = (tag: string) => removeTag(tag);
  scope.listen(host, 'click', event => { const button = eventElement(event)?.closest<HTMLElement>('[data-hw-remove-tag]'); if (button) removeTag(value[Number(button.dataset.hwRemoveTag)] || '', button); });
  scope.listen(input, 'compositionstart', () => { composing = true; }); scope.listen(input, 'compositionend', () => { composing = false; });
  scope.listen(input, 'keydown', event => {
    const key = event as KeyboardEvent; if (key.defaultPrevented || composing || key.isComposing || key.ctrlKey || key.metaKey || key.altKey || isDisabled(input) || readOnly(root, input)) return;
    if ((key.key === 'Enter' || key.key === ',') && input.value.trim()) { key.preventDefault(); add(input.value); }
    else if (key.key === 'Backspace' && !input.value && value.length) { key.preventDefault(); remove(value.at(-1)!); }
  });
  scope.listen(input, 'paste', event => { if (isDisabled(input) || readOnly(root, input)) return; const text = (event as ClipboardEvent).clipboardData?.getData('text') || ''; if (/[,\n]/u.test(text)) { event.preventDefault(); text.split(/[,\n]/u).forEach(add); } });
  const submission = observeFailedSubmission(input, next => { failed = next; applyInvalid(); }); scope.add(() => submission.destroy());
  const reset = observeFormReset(input, () => {
    if (scope.destroyed) return;
    const previous = value; value = [...initial]; input.value = ''; failed = false; applyInvalid(); render();
    if (!sameValue(previous, value)) { emit(root, { value: [...value] }); options.onValueChange?.([...value]); }
  });
  scope.add(() => reset.destroy());
  const Observer = input.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(render);
    observer.observe(input, { attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'readonly'] });
    for (let ancestor = input.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.localName === 'fieldset') observer.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
    }
    scope.add(() => observer.disconnect());
  }
  render(); return { get value() { return [...value]; }, add, remove, focus: focusOn(scope, () => input), destroy: () => scope.destroy() };
}
