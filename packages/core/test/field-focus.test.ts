import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindGroupLabel, observeFieldFocus } from '../src/internal.js';

const observers: { destroy(): void }[] = [];
beforeEach(() => {
  document.body.innerHTML = '<label for="group" id="label">Birth date <b>required</b> <a href="#help">Help</a></label><fieldset id="group"><label id="part">Month<input id="month"></label><input id="year"></fieldset><button id="next">Next</button>';
});
afterEach(() => { observers.splice(0).forEach(observer => observer.destroy()); vi.restoreAllMocks(); document.body.replaceChildren(); });

const element = (id: string) => document.getElementById(id)!;
const send = (id: string, type: string, init: MouseEventInit = {}) => element(id).dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, ...init }));
/** A pressed button takes the focus; a pressed text takes it from the field and gives it to nothing. */
const press = (id: string) => { send(id, 'mousedown', { buttons: 1 }); const next = element(id); if (next.tabIndex >= 0) next.focus(); else (document.activeElement as HTMLElement).blur(); };
/** Microtasks first, then the task after a release. */
const settle = () => new Promise(resolve => { setTimeout(resolve, 0); });
function observe() {
  const calls: string[] = [];
  observers.push(observeFieldFocus(element('group'), { enter: () => { calls.push('enter'); }, leave: () => { calls.push('leave'); } }));
  return calls;
}

describe('observeFieldFocus', () => {
  it('[FIELD-FOCUS-01] tells when focus comes and goes, once the caret is in place, and not for a move inside', async () => {
    const calls = observe(), month = element('month') as HTMLInputElement; month.value = '1234';
    observers.push(observeFieldFocus(month, { enter: () => { calls.push(`caret ${month.selectionStart}`); } }));
    month.focus(); month.setSelectionRange(2, 2); expect(calls).toEqual([]);
    await Promise.resolve(); expect(calls).toEqual(['caret 2', 'enter']);
    element('year').focus(); await settle(); expect(calls).toEqual(['caret 2', 'enter']);
    element('next').focus(); expect(calls).toEqual(['caret 2', 'enter', 'leave']);
  });

  it('[FIELD-FOCUS-02] waits for the end of a press, so that the caret and the click find the page as it was', async () => {
    const calls = observe(); element('next').addEventListener('click', () => { calls.push('click'); });
    press('year'); await settle(); expect(calls).toEqual([]);
    send('year', 'mouseup'); expect(calls).toEqual([]); await settle(); expect(calls).toEqual(['enter']);
    press('next'); await settle(); expect(calls).toEqual(['enter']);
    send('next', 'mouseup'); send('next', 'click'); await settle(); expect(calls).toEqual(['enter', 'click', 'leave']);
  });

  it('[FIELD-FOCUS-03] says nothing when the click brings focus back, as on the label of another input', async () => {
    const calls = observe(); element('year').focus(); await settle();
    press('part'); expect(document.activeElement).toBe(document.body); send('part', 'mouseup'); send('part', 'click');
    element('month').focus(); // A browser does this for the label; jsdom does not.
    await settle(); expect(calls).toEqual(['enter', 'enter']);
  });

  it('[FIELD-FOCUS-04] does not take another window for a leave', async () => {
    const calls = observe(), year = element('year'); year.focus(); await settle();
    const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(false); year.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); await settle(); expect(calls).toEqual(['enter']);
    focused.mockReturnValue(true); year.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); year.blur(); await settle(); expect(calls).toEqual(['enter', 'leave']);
  });

  it.each([['dragend', {}], ['contextmenu', {}], ['mousemove', { buttons: 0 }], ['keydown', {}]] as const)('[FIELD-FOCUS-05] ends a press whose mouseup never comes with %s', async (type, init) => {
    const calls = observe(); element('year').focus(); await settle(); press('next');
    send('next', 'mousemove', { buttons: 1 }); element('next').dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', repeat: true, bubbles: true })); await settle(); expect(calls).toEqual(['enter']);
    send('next', type, init); await settle(); expect(calls).toEqual(['enter', 'leave']);
    element('year').focus(); await settle(); element('next').focus(); expect(calls).toEqual(['enter', 'leave', 'enter', 'leave']);
  });

  it('[FIELD-FOCUS-06] starts with the focus it finds, and says nothing after destroy', async () => {
    element('month').focus(); const calls = observe(); await settle(); expect(calls).toEqual(['enter']);
    press('next'); send('next', 'mouseup'); observers.pop()!.destroy(); await settle(); element('month').focus(); element('next').focus(); await settle(); expect(calls).toEqual(['enter']);
    element('month').focus(); const late = observe(); observers.pop()!.destroy(); await settle(); expect(late).toEqual([]);
  });

  it('[FIELD-FOCUS-07] finds the focus of a shadow tree', async () => {
    const host = document.createElement('div'); document.body.append(host); const root = host.attachShadow({ mode: 'open' }); root.innerHTML = '<div><input></div>';
    const calls: string[] = []; observers.push(observeFieldFocus(root.querySelector('div')!, { enter: () => { calls.push('enter'); }, leave: () => { calls.push('leave'); } }));
    root.querySelector('input')!.focus(); await settle(); root.querySelector('input')!.blur(); await settle(); expect(calls).toEqual(['enter', 'leave']);
  });
});

describe('bindGroupLabel', () => {
  it('[GROUP-LABEL-01] moves focus for a click on the label of the group, and on its text', () => {
    observers.push(bindGroupLabel(element('group'), () => element('month').focus()));
    element('label').click(); expect(document.activeElement).toBe(element('month'));
    element('year').focus(); element('label').querySelector('b')!.click(); expect(document.activeElement).toBe(element('month'));
  });

  it('[GROUP-LABEL-02] leaves a link inside the label, other labels, a prevented click and a group without id alone', () => {
    const focus = vi.fn(); observers.push(bindGroupLabel(element('group'), focus));
    element('label').querySelector('a')!.click(); element('part').click(); element('next').click(); expect(focus).not.toHaveBeenCalled();
    element('label').addEventListener('click', event => event.preventDefault(), { once: true }); element('label').click(); expect(focus).not.toHaveBeenCalled();
    element('group').removeAttribute('id'); (element('label') as HTMLLabelElement).htmlFor = ''; element('label').click(); expect(focus).not.toHaveBeenCalled();
  });

  it('[GROUP-LABEL-03] stops with destroy', () => {
    const focus = vi.fn(); bindGroupLabel(element('group'), focus).destroy(); element('label').click(); expect(focus).not.toHaveBeenCalled();
  });
});
