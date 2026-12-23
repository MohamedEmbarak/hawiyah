import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFirstInvalidControl, getValidateOn, getValidationIssue, observeFormSubmit } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); });
const page = (html: string) => { document.body.innerHTML = html; return document.body; };
const input = (selector: string) => document.querySelector<HTMLInputElement>(selector)!;
const order = ['badInput', 'valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch'] as const;

describe('getValidationIssue', () => {
  it('[ISSUE-01] names the first failure in one fixed order', () => {
    // Each issue together with all that come after it.
    order.forEach((issue, index) => expect(getValidationIssue(Object.fromEntries(order.map((name, at) => [name, at >= index])))).toBe(issue));
    expect(getValidationIssue({})).toBeUndefined(); expect(getValidationIssue(null)).toBeUndefined(); expect(getValidationIssue(undefined)).toBeUndefined();
  });

  it('[ISSUE-03] does not call a text missing that is there and cannot be read, as the browser does not either', () => {
    // A required number field with "1e", or a required date with one part: the value is empty.
    expect(getValidationIssue({ valueMissing: true, badInput: true })).toBe('badInput'); expect(getValidationIssue({ valueMissing: true, badInput: false })).toBe('valueMissing');
  });

  it('[ISSUE-02] reads the validity of real controls, and a custom validity is no issue of its own', () => {
    page('<input id="email" type="email" value="none"><input id="code" pattern="[0-9]+" value="abc" required><input id="count" type="number" min="5" step="5" value="2"><textarea required></textarea>');
    expect(getValidationIssue(input('#email').validity)).toBe('typeMismatch'); expect(getValidationIssue(input('#code').validity)).toBe('patternMismatch');
    expect(getValidationIssue(input('#count').validity)).toBe('rangeUnderflow'); expect(getValidationIssue(input('textarea').validity)).toBe('valueMissing');
    input('#count').value = '5'; expect(getValidationIssue(input('#count').validity)).toBeUndefined(); input('#count').value = '7'; expect(getValidationIssue(input('#count').validity)).toBe('stepMismatch');
    input('#count').value = '5'; input('#count').setCustomValidity('No places left'); expect(getValidationIssue(input('#count').validity)).toBeUndefined();
    input('#code').value = ''; input('#code').setCustomValidity('Ask the office'); expect(getValidationIssue(input('#code').validity)).toBe('valueMissing');
  });
});

describe('getValidateOn', () => {
  it('[VALIDATE-ON-01] takes the choice of the component, then that of its form, else blur', () => {
    page('<form id="plain"><input id="a"></form><form id="late" data-hw-validate-on="submit"><input id="b"><fieldset><div id="group"><input></div></fieldset></form><input id="c" form="late"><input id="d">');
    expect(getValidateOn(input('#a'))).toBe('blur'); expect(getValidateOn(input('#b'))).toBe('submit'); expect(getValidateOn(input('#d'))).toBe('blur');
    // A control outside the form element, and an element that holds the controls of one question.
    expect(getValidateOn(input('#c'))).toBe('submit'); expect(getValidateOn(document.querySelector('#group'))).toBe('submit'); expect(getValidateOn(document.querySelector('fieldset'))).toBe('submit');
    expect(getValidateOn(input('#b'), 'blur')).toBe('blur'); expect(getValidateOn(input('#a'), 'submit')).toBe('submit');
  });

  it('[VALIDATE-ON-02] ignores a word that it does not know, and follows a form that changes', () => {
    page('<form id="late" data-hw-validate-on="submit"><input id="a"></form><form id="odd" data-hw-validate-on="input"><input id="b"></form>');
    expect(getValidateOn(input('#b'))).toBe('blur'); expect(getValidateOn(input('#a'), 'change')).toBe('submit'); expect(getValidateOn(input('#a'), null)).toBe('submit'); expect(getValidateOn(input('#a'), '')).toBe('submit');
    input('#a').setAttribute('form', 'odd'); expect(getValidateOn(input('#a'))).toBe('blur');
    document.querySelector('#odd')!.setAttribute('data-hw-validate-on', 'submit'); expect(getValidateOn(input('#a'))).toBe('submit');
  });

  it('[VALIDATE-ON-03] answers without an element, as while a server renders', () => {
    expect(getValidateOn(null)).toBe('blur'); expect(getValidateOn(undefined, 'submit')).toBe('submit'); expect(getValidateOn(undefined)).toBe('blur');
  });
});

describe('getFirstInvalidControl', () => {
  it('[FIRST-INVALID-01] finds the first failing control in document order, whatever the form attribute says about its place', () => {
    page('<input id="before" form="f" required value="x"><form id="f"><input id="one" required value="x"><fieldset><select id="two" required><option value="">-</option></select></fieldset><textarea id="three" required></textarea></form><input id="after" form="f" required><form><input id="other" required></form>');
    const form = document.querySelector<HTMLFormElement>('#f')!;
    expect(getFirstInvalidControl(form)?.id).toBe('two');
    input('#before').value = ''; expect(getFirstInvalidControl(form)?.id).toBe('before'); input('#before').value = 'x';
    document.querySelector<HTMLSelectElement>('#two')!.required = false; expect(getFirstInvalidControl(form)?.id).toBe('three');
    input('#three').value = 'x'; expect(getFirstInvalidControl(form)?.id).toBe('after');
    input('#after').value = 'x'; expect(getFirstInvalidControl(form)).toBeNull(); expect(getFirstInvalidControl(null)).toBeNull(); expect(getFirstInvalidControl(input('#other').form)?.id).toBe('other');
  });

  it('[FIRST-INVALID-02] passes over controls that are not validated, and counts a custom validity', () => {
    page('<form><input id="off" required disabled><input id="fixed" required readonly><fieldset disabled><input id="inside" required></fieldset><input type="hidden" required><button type="button">Run</button><input id="full" value="x"><input id="radio" type="radio" name="r" required><input type="radio" name="r"></form>');
    const form = document.querySelector('form')!;
    for (const id of ['off', 'fixed', 'inside']) input(`#${id}`).setCustomValidity('Wrong');
    expect(getFirstInvalidControl(form)?.id).toBe('radio');
    input('#full').setCustomValidity('Taken'); expect(getFirstInvalidControl(form)?.id).toBe('full');
    input('#off').disabled = false; expect(getFirstInvalidControl(form)?.id).toBe('off');
  });
});

describe('observeFormSubmit', () => {
  /** What the form holds when the browser, or a handler that sends it by script, reads it. */
  const submit = (form: HTMLFormElement) => form.requestSubmit();

  it('[FORM-SUBMIT-01] runs once for each submission, before the handlers of the application', () => {
    page('<form><input name="x" value="1"><button name="send" value="yes">Send</button></form>');
    const form = document.querySelector('form')!, seen: string[] = [];
    form.addEventListener('submit', event => { event.preventDefault(); seen.push(`application ${new FormData(form).get('x')}`); }, true);
    const observer = observeFormSubmit(input('input'), event => { seen.push(`helper ${(event.submitter as HTMLButtonElement | null)?.value ?? '-'}`); input('input').value = '2'; });
    form.querySelector('button')!.click();
    expect(seen).toEqual(['helper yes', 'application 2']);
    submit(form); expect(seen.slice(2)).toEqual(['helper -', 'application 2']);
    observer.destroy(); observer.destroy(); submit(form); expect(seen.slice(4)).toEqual(['application 2']);
  });

  it('[FORM-SUBMIT-02] is silent while the constraints fail, and for other forms', () => {
    page('<form id="a"><input id="x" required></form><form id="b"></form>');
    const run = vi.fn(); for (const form of document.querySelectorAll('form')) form.addEventListener('submit', event => event.preventDefault());
    observeFormSubmit(input('#x'), run);
    submit(document.querySelector('#a')!); submit(document.querySelector('#b')!); expect(run).not.toHaveBeenCalled();
    input('#x').value = '1'; submit(document.querySelector('#a')!); expect(run).toHaveBeenCalledTimes(1);
  });

  it('[FORM-SUBMIT-03] follows the form attribute, a replaced form and an element that holds the controls', () => {
    page('<form id="a"></form><form id="b"></form><div id="group"><input name="x" form="a"></div>');
    const run = vi.fn(), own = vi.fn(); document.body.addEventListener('submit', event => event.preventDefault());
    observeFormSubmit(input('input'), run); observeFormSubmit(document.querySelector('#group')!, own);
    submit(document.querySelector('#a')!); expect([run.mock.calls.length, own.mock.calls.length]).toEqual([1, 1]);
    input('input').setAttribute('form', 'b'); submit(document.querySelector('#a')!); expect(run).toHaveBeenCalledTimes(1); submit(document.querySelector('#b')!); expect(run).toHaveBeenCalledTimes(2);
    const next = document.createElement('form'); next.id = 'b'; document.querySelector('#b')!.replaceWith(next);
    submit(next); expect([run.mock.calls.length, own.mock.calls.length]).toEqual([3, 3]);
  });

  it('[FORM-SUBMIT-04] hears a form that is connected later, and one in a shadow tree', () => {
    const form = document.createElement('form'); form.innerHTML = '<input name="x">'; form.addEventListener('submit', event => event.preventDefault());
    const run = vi.fn(); observeFormSubmit(form.querySelector('input')!, run);
    document.body.append(form); submit(form); expect(run).toHaveBeenCalledTimes(1);
    const host = document.createElement('div'); document.body.append(host); const shadow = host.attachShadow({ mode: 'open' }); shadow.innerHTML = '<form><input></form>';
    shadow.querySelector('form')!.addEventListener('submit', event => event.preventDefault());
    const inside = vi.fn(); observeFormSubmit(shadow.querySelector('input')!, inside); submit(shadow.querySelector('form')!); expect(inside).toHaveBeenCalledTimes(1); expect(run).toHaveBeenCalledTimes(1);
  });
});
