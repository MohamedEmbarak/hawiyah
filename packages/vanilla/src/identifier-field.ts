import { formatIdentifier, getIdentifierViolation, normalizeIdentifier, observeFieldValue, observeFormReset } from '@hawiyah/core';
import type { IdentifierFormat } from '@hawiyah/core';
import { createCleanup, getIdentifierInputMode, hasText, observeFailedSubmission, observeFieldFocus, requireText, resolveIdentifierFormat, rewriteInputText, setOwnValidity } from '@hawiyah/core/internal';
import { emit, ensureId, focusOn, named, remember, rememberValidity, required, text, validityMessage, writeText } from './dom.js';
import { createFieldMessage } from './field-message.js';
import type { FocusableController } from './value-controller.js';

export interface IdentifierFieldOptions {
  /** The name of a packaged format ('iban', 'national-id', 'residency' or 'commercial-registration'), or a rule with length, prefix, characters, groups and check:
   * the option, else data-hw-format with the name or the rule as JSON. Required. It checks how the value is written, never that it was issued. */
  format?: IdentifierFormat;
  /** The default value: the option, else data-hw-value, else the value of the authored input. */
  value?: string;
  /** Shown once focus left the field with a value that does not have the format, or after a failed submission (data-hw-invalid-message). Required. */
  invalidMessage?: string;
  /** Name of the input where the markup has none (data-hw-label). */
  label?: string;
  onValueChange?: (value: string) => void;
}
export interface IdentifierFieldController extends FocusableController {
  /** The canonical identifier: Latin digits, upper-case letters, no separators. It can be incomplete or invalid. */
  readonly value: string;
  /** Does not report the value it was given. */
  setValue(value: string): void; destroy(): void;
}

function readFormat(source: string | undefined): IdentifierFormat {
  return (source?.trim().startsWith('{') ? JSON.parse(source) : source) as IdentifierFormat;
}

/** An identity, registration or account number of a known format, over an input marked data-hw-identifier-input. */
export function createIdentifierField(root: HTMLElement, options: IdentifierFieldOptions = {}): IdentifierFieldController {
  const input = required<HTMLInputElement>(root, '[data-hw-identifier-input]');
  const format = options.format ?? readFormat(root.dataset.hwFormat);
  const grouped = Boolean(resolveIdentifierFormat(format).groups?.length), mode = getIdentifierInputMode(format);
  const normalize = (typed: string) => normalizeIdentifier(typed, format);
  const scope = createCleanup();
  const originalValue = input.value, originalInvalid = input.getAttribute('aria-invalid');
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  const id = ensureId(scope, input, 'identifier-field');
  remember(scope, input, ['type', 'name', 'class', 'dir', 'inputmode', 'spellcheck', 'autocapitalize', 'maxlength', 'aria-invalid', 'aria-label']);
  rememberValidity(scope, input); scope.add(() => { input.value = originalValue; });
  if (!named(input) && ![...input.labels ?? []].some(label => hasText(label.textContent))) writeText(input, 'aria-label', 'IdentifierField', 'label', text(root, 'label', options.label));
  const message = text(root, 'invalidMessage', options.invalidMessage); requireText('IdentifierField', 'invalidMessage', message);
  input.type = 'text'; input.dir = 'ltr'; input.classList.add('hw-identifier-field');
  input.setAttribute('inputmode', mode); input.setAttribute('spellcheck', 'false'); input.setAttribute('autocapitalize', mode === 'text' ? 'characters' : 'off');
  // A maxlength would cut a pasted text before its separators are removed.
  input.removeAttribute('maxlength');
  // The visible text has spaces, so a hidden input submits the value under the name of the authored input.
  const canonical = grouped && input.name ? root.ownerDocument.createElement('input') : undefined;
  if (canonical) { canonical.type = 'hidden'; canonical.name = input.name; input.removeAttribute('name'); input.after(canonical); scope.add(() => canonical.remove()); }
  const showMessage = createFieldMessage(scope, root, input, id);

  const initial = normalize(options.value ?? root.dataset.hwValue ?? originalValue);
  const active = () => (input.getRootNode() as Document | ShadowRoot).activeElement === input;
  let current = initial, notified = initial, composing = false, editing = active() && !input.readOnly, committed = false, failed = false;
  const render = () => {
    // A composed text stays as it is until its composition ends.
    const shown = editing ? current : formatIdentifier(current, format);
    if (!composing && input.value !== shown) input.value = shown;
    const violation = getIdentifierViolation(current, format);
    setOwnValidity(input, violation ? validityMessage('IdentifierField', 'invalidMessage', message) : '');
    if (failed && input.validity.valid) failed = false;
    const reported = violation !== '' && (committed || failed);
    if (reported || failed) input.setAttribute('aria-invalid', 'true'); else if (originalInvalid === null) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', originalInvalid);
    showMessage(reported ? message : undefined); presence.refresh();
    if (canonical) {
      canonical.value = current; canonical.disabled = input.disabled;
      const form = input.getAttribute('form'); if (form) canonical.setAttribute('form', form); else canonical.removeAttribute('form');
    }
  };
  const notify = () => { if (notified === current) return; notified = current; emit<'IdentifierField'>(root, { value: current }); options.onValueChange?.(current); };
  const type = () => {
    if (!composing) rewriteInputText(input, normalize);
    // A browser fills the field without focus: then the value is shown in groups at once.
    editing = active(); current = normalize(input.value);
    if (!getIdentifierViolation(current, format)) committed = false;
    render(); notify();
  };
  scope.listen(input, 'input', type); scope.listen(input, 'change', type);
  scope.listen(input, 'compositionstart', () => { composing = true; }); scope.listen(input, 'compositionend', () => { composing = false; type(); });
  const focus = observeFieldFocus(input, {
    enter() { if (input.readOnly) return; if (!composing) rewriteInputText(input, normalize); editing = true; render(); },
    leave() { editing = false; if (!input.readOnly) committed = getIdentifierViolation(current, format) !== ''; render(); },
  });
  scope.add(() => focus.destroy());
  const submission = observeFailedSubmission(input, next => { if (next !== failed) { failed = next; render(); } });
  scope.add(() => submission.destroy());
  const resets = observeFormReset(input, () => { if (scope.destroyed) return; current = initial; committed = false; render(); notify(); });
  scope.add(() => resets.destroy());
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(() => { if (canonical && input.name) { canonical.name = input.name; input.removeAttribute('name'); } render(); });
    observer.observe(input, { attributes: true, attributeFilter: ['disabled', 'form', 'name', 'readonly', 'required'] });
    scope.add(() => observer.disconnect());
  }
  render();
  return {
    get value() { return current; },
    setValue(value) { if (scope.destroyed) return; current = notified = normalize(value); committed = false; render(); },
    focus: focusOn(scope, () => input), destroy: () => scope.destroy(),
  };
}
