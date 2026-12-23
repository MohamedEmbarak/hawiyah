import { afterEach, describe, expect, it } from 'vitest';
import { observeFailedSubmission } from '../src/failed-submission.js';

afterEach(() => document.body.replaceChildren());
const page = (html: string) => { document.body.innerHTML = html; const form = document.body.querySelector('form')!; form.addEventListener('submit', event => event.preventDefault()); return form; };
const event = (element: Element, type: string) => element.dispatchEvent(new Event(type, { bubbles: true }));

describe('observeFailedSubmission', () => {
  it('[FAILED-SUBMISSION-01] reports the failure, the first valid value after it, and nothing after destroy', () => {
    const form = page('<form><input name="x" required></form>'), input = form.querySelector('input')!; const seen: boolean[] = [];
    const observer = observeFailedSubmission(input, failed => seen.push(failed));
    form.requestSubmit(); expect(seen).toEqual([true]);
    event(input, 'input'); expect(seen).toEqual([true]);
    input.value = 'text'; event(input, 'input'); expect(seen).toEqual([true, false]);
    observer.destroy(); observer.destroy(); input.value = ''; form.requestSubmit(); expect(seen).toEqual([true, false]);
  });

  it('[FAILED-SUBMISSION-02] hears the application first, so that a custom validity it clears counts', () => {
    const form = page('<form><input name="x" type="range"></form>'), input = form.querySelector('input')!; const seen: boolean[] = [];
    observeFailedSubmission(input, failed => seen.push(failed)); input.setCustomValidity('Refused'); form.requestSubmit();
    form.addEventListener('input', () => input.setCustomValidity('')); event(input, 'input'); expect(seen).toEqual([true, false]);
  });

  it('[FAILED-SUBMISSION-03] follows a group as a whole and a radio through the other members of its group', () => {
    const form = page('<form><fieldset><input type="radio" name="x" value="a" required><input type="radio" name="x" value="b" required></fieldset><input type="radio" name="y"></form>');
    const [first, second, other] = [...form.querySelectorAll('input')], group: boolean[] = [], radio: boolean[] = [];
    observeFailedSubmission(form.querySelector('fieldset')!, failed => group.push(failed)); observeFailedSubmission(first!, failed => radio.push(failed));
    form.requestSubmit(); expect([group.at(-1), radio.at(-1)]).toEqual([true, true]);
    other!.click(); expect([group.at(-1), radio.at(-1)]).toEqual([true, true]);
    second!.click(); expect([group.at(-1), radio.at(-1)]).toEqual([false, false]);
  });

  it('[FAILED-SUBMISSION-04] ends with a form reset while the control is still empty, and through refresh after a value without an event', async () => {
    const form = page('<form><input name="x" required></form>'), input = form.querySelector('input')!; const seen: boolean[] = [];
    const observer = observeFailedSubmission(input, failed => seen.push(failed));
    form.requestSubmit(); form.reset(); await Promise.resolve(); expect(seen).toEqual([true, false]);
    form.requestSubmit(); observer.refresh(); expect(seen).toEqual([true, false, true]); input.value = 'text'; observer.refresh(); expect(seen).toEqual([true, false, true, false]);
  });

  it('[FAILED-SUBMISSION-06] checks a value change when `later` does, and ends with a reset without it', async () => {
    const form = page('<form><input name="x" required></form>'), input = form.querySelector('input')!; const seen: boolean[] = [], checks: (() => void)[] = [];
    observeFailedSubmission(input, failed => seen.push(failed), check => checks.push(check)); form.requestSubmit(); input.value = 'text'; event(input, 'input');
    // The rule of the component comes after the event: the value was never valid.
    input.setCustomValidity('Incomplete'); expect(seen).toEqual([true]); checks.pop()!(); expect(seen).toEqual([true]);
    input.setCustomValidity(''); event(input, 'change'); expect(seen).toEqual([true]); checks.pop()!(); expect(seen).toEqual([true, false]);
    input.value = ''; form.requestSubmit(); form.reset(); await Promise.resolve(); expect([seen.at(-1), checks.length]).toEqual([false, 0]);
  });

  it('[FAILED-SUBMISSION-07] checks a choice with its change event, after a component that takes it back', () => {
    const form = page('<form><input type="checkbox" name="x" required></form>'), input = form.querySelector('input')!; const seen: boolean[] = [];
    observeFailedSubmission(input, failed => seen.push(failed)); form.requestSubmit(); let refused = true;
    input.addEventListener('change', () => { if (refused) input.checked = false; }); input.click(); expect([input.checked, seen]).toEqual([false, [true]]);
    refused = false; input.click(); expect(seen).toEqual([true, false]);
  });

  it('[FAILED-SUBMISSION-08] keeps a failure that comes after a reset, although the reset is reported later', async () => {
    const form = page('<form><input name="x" required></form>'), input = form.querySelector('input')!; const seen: boolean[] = [];
    observeFailedSubmission(input, failed => seen.push(failed));
    form.requestSubmit(); form.reset(); form.requestSubmit(); await Promise.resolve(); expect(seen.at(-1)).toBe(true);
    form.reset(); await Promise.resolve(); expect(seen.at(-1)).toBe(false);
  });

  it('[FAILED-SUBMISSION-09] follows a list of controls, and no other control of the element around them', async () => {
    const form = page('<form><fieldset><input type="radio" name="x" value="a" required><input type="radio" name="x" value="b" required><input name="other" required></fieldset></form>');
    const [first, second, other] = [...form.querySelectorAll('input')], seen: boolean[] = [];
    const observer = observeFailedSubmission([first!, second!], failed => seen.push(failed));
    other!.checkValidity(); expect(seen).toEqual([]);
    form.requestSubmit(); expect(seen.at(-1)).toBe(true); second!.click(); expect([seen.at(-1), other!.validity.valid]).toEqual([false, false]);
    form.reset(); await Promise.resolve(); form.requestSubmit(); expect(seen.at(-1)).toBe(true); form.reset(); await Promise.resolve(); expect(seen.at(-1)).toBe(false);
    observer.destroy(); form.requestSubmit(); expect(seen.at(-1)).toBe(false);
    observeFailedSubmission([], () => { throw new Error('reported'); }).refresh();
  });

  it('[FAILED-SUBMISSION-05] does nothing without a DOM that can listen', () => {
    const observer = observeFailedSubmission({} as Element, () => { throw new Error('reported'); }); observer.refresh(); observer.destroy();
  });
});
