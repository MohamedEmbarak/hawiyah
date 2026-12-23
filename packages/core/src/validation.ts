import { observeFormEvent, owningForm } from './form-reset.js';

/** What is wrong with a value, by the name that the browser gives it in `validity`. */
export type FieldValidationIssue =
  | 'valueMissing' | 'typeMismatch' | 'patternMismatch' | 'tooLong' | 'tooShort' | 'rangeUnderflow' | 'rangeOverflow' | 'stepMismatch' | 'badInput';

// One field has one message, so the order decides which it is. A text that the browser cannot read, such as "1e" in a number
// field or one part of a date, leaves the value empty, so a required field fails both constraints. The reader has typed
// something, and Chrome and Safari then speak of the text too.
const issues: readonly FieldValidationIssue[] = ['badInput', 'valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch'];

/** The first constraint that the native control fails, or undefined. A custom validity is none of them: it is a text already,
 * and the control has it in `validationMessage`. */
export function getValidationIssue(validity: Partial<Pick<ValidityState, FieldValidationIssue>> | null | undefined): FieldValidationIssue | undefined {
  return issues.find(issue => validity?.[issue] === true);
}

/**
 * When a field checks a value that the reader entered: when the focus leaves it (`'blur'`) or with a failed submission only
 * (`'submit'`). `own` is the choice of the component; without one the form decides for all its fields with
 * `data-hw-validate-on`, else it is `'blur'`. Read it at the moment of the check, because the form of a control can change. A
 * component that renders on a server has no element yet and gets its own choice or `'blur'`.
 */
export function getValidateOn(control: Element | null | undefined, own?: string | null): 'blur' | 'submit' {
  if (own === 'blur' || own === 'submit') return own;
  return control && owningForm(control)?.getAttribute('data-hw-validate-on') === 'submit' ? 'submit' : 'blur';
}

/** The first control in document order that fails its constraints, controls outside the form element with a `form` attribute
 * included: where a failed submission leads the reader. Null when none fails or there is no form. */
export function getFirstInvalidControl(form: HTMLFormElement | null | undefined): HTMLElement | null {
  // A disabled or read-only control is not validated, whatever its validity says.
  const failing = (control: Element) => (control as HTMLInputElement).willValidate && !(control as HTMLInputElement).validity.valid;
  return Array.from(form?.elements ?? []).find(failing) as HTMLElement | undefined ?? null;
}

/** Runs `listener` when the form that owns `control` is submitted, before the browser reads the form and before the handlers of
 * the application do. A submission that fails the constraints has no such event. Which form owns the control is read at that
 * moment, as observeFormReset does it. The document of a server (no getRootNode) submits nothing, so nothing listens there. */
export function observeFormSubmit(control: Element, listener: (event: SubmitEvent) => void): { destroy(): void } {
  if (typeof control.getRootNode !== 'function') return { destroy() {} };
  return observeFormEvent(control, 'submit', event => listener(event as SubmitEvent));
}
