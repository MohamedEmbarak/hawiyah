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

describe('observeFieldFocus with release', () => {
  function observeAll(field = element('group')) {
    const calls: string[] = [];
    observers.push(observeFieldFocus(field, { enter: () => { calls.push('enter'); }, release: () => { calls.push('release'); }, leave: () => { calls.push('leave'); } }));
    return calls;
  }

  it('[FIELD-RELEASE-01] runs when the press that takes the focus ends and before its click, and leave after the click', async () => {
    const calls = observeAll(); element('next').addEventListener('mouseup', () => { calls.push('mouseup'); }); element('next').addEventListener('click', () => { calls.push('click'); });
    element('year').focus(); await settle(); press('next'); await settle(); expect(calls).toEqual(['enter']);
    send('next', 'mouseup'); send('next', 'click'); expect(calls).toEqual(['enter', 'release', 'mouseup', 'click']); await settle(); expect(calls).toEqual(['enter', 'release', 'mouseup', 'click', 'leave']);
  });

  it('[FIELD-RELEASE-02] runs at once, before leave, when a key or a script moves the focus, and not for a move inside or another window', async () => {
    const calls = observeAll(); element('month').focus(); await settle();
    element('year').focus(); expect(calls).toEqual(['enter']);
    vi.spyOn(document, 'hasFocus').mockReturnValueOnce(false); element('year').dispatchEvent(new FocusEvent('focusout', { bubbles: true })); expect(calls).toEqual(['enter']);
    element('next').focus(); expect(calls).toEqual(['enter', 'release', 'leave']); await settle(); expect(calls).toEqual(['enter', 'release', 'leave']);
  });

  it('[FIELD-RELEASE-03] puts the value into the data of the submit button that is pressed, and lifts what would block the submission', async () => {
    document.body.innerHTML = '<form><div id="field"><input id="draft"><input type="hidden" name="tag" disabled></div><button id="send" name="send" value="yes">Send</button></form>';
    const draft = element('draft') as HTMLInputElement, tag = document.querySelector<HTMLInputElement>('[name="tag"]')!, sent: string[][] = [];
    document.querySelector('form')!.addEventListener('submit', event => { event.preventDefault(); sent.push([...new FormData(event.target as HTMLFormElement, event.submitter)].map(([name, value]) => `${name}=${String(value)}`)); });
    observers.push(observeFieldFocus(element('field'), { release: () => { tag.value = draft.value; tag.disabled = false; draft.setCustomValidity(''); } }));
    draft.focus(); draft.value = 'permits'; draft.setCustomValidity('Enter a word'); await settle();
    press('send'); send('send', 'mouseup'); element('send').click(); expect(sent).toEqual([['tag=permits', 'send=yes']]);
  });

  it('[FIELD-RELEASE-04] waits for a click that brings the focus back: on the field itself, on a label of it and on the label of a group', async () => {
    const calls = observeAll(); element('year').focus(); await settle();
    // The empty area of the field, whose click the component answers with focus.
    press('group'); send('group', 'mouseup'); expect(calls).toEqual(['enter']); send('group', 'click'); element('year').focus(); await settle(); expect(calls).toEqual(['enter', 'enter']);
    press('part'); send('part', 'mouseup'); send('part', 'click'); element('month').focus(); await settle(); expect(calls).toEqual(['enter', 'enter', 'enter']);
    observers.push(bindGroupLabel(element('group'), () => element('month').focus()));
    press('label'); send('label', 'mouseup'); send('label', 'click'); expect(document.activeElement).toBe(element('month')); await settle(); expect(calls).toEqual(['enter', 'enter', 'enter', 'enter']);
    // The click did not bring it back after all, and a link inside the label takes it away.
    press('group'); send('group', 'mouseup'); expect(calls).toHaveLength(4); await settle(); expect(calls.slice(4)).toEqual(['release', 'leave']);
    element('year').focus(); await settle(); const link = element('label').querySelector('a')!; link.id = 'link'; press('link'); send('link', 'mouseup'); expect(calls.slice(6)).toEqual(['enter', 'release']); await settle(); expect(calls.slice(6)).toEqual(['enter', 'release', 'leave']);
  });

  it('[FIELD-RELEASE-04] waits for the click on the label of a group in a shadow tree', async () => {
    const host = document.createElement('div'); document.body.append(host); const root = host.attachShadow({ mode: 'open' }); root.innerHTML = '<label for="date">Date</label><fieldset id="date"><input></fieldset>';
    const group = root.querySelector('fieldset')!, part = root.querySelector('input')!, on = (type: string) => root.querySelector('label')!.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true }));
    const calls = observeAll(group); observers.push(bindGroupLabel(group, () => part.focus())); part.focus(); await settle();
    on('mousedown'); part.blur(); on('mouseup'); on('click'); expect(root.activeElement).toBe(part); await settle(); expect(calls).toEqual(['enter', 'enter']);
  });

  it.each([['dragend', {}], ['contextmenu', {}], ['mousemove', { buttons: 0 }], ['keydown', {}]] as const)('[FIELD-RELEASE-05] runs with %s when that ends the press', async (type, init) => {
    const calls = observeAll(); element('year').focus(); await settle(); press('next'); send('next', 'mousemove', { buttons: 1 }); expect(calls).toEqual(['enter']);
    send('next', type, init); expect(calls).toEqual(['enter', 'release']); send('next', 'mouseup'); expect(calls).toEqual(['enter', 'release']); await settle(); expect(calls).toEqual(['enter', 'release', 'leave']);
  });

  it('[FIELD-RELEASE-06] leaves no timer and no call after destroy', async () => {
    const calls = observeAll(), clear = vi.spyOn(window, 'clearTimeout'), set = vi.spyOn(window, 'setTimeout'); element('year').focus(); await settle();
    press('next'); send('next', 'mouseup'); expect(calls).toEqual(['enter', 'release']); const timer = set.mock.results.at(-1)!.value as number;
    const observer = observers.pop()!; observer.destroy(); observer.destroy(); expect(clear).toHaveBeenCalledWith(timer); await settle(); expect(calls).toEqual(['enter', 'release']);
    element('year').focus(); const late = observeAll(); await settle(); press('next'); observers.pop()!.destroy(); send('next', 'mouseup'); await settle(); expect(late).toEqual(['enter']);
  });

  it('[FIELD-RELEASE-07] tells nothing more when release has ended the observer', async () => {
    const end = () => { const calls: string[] = [], observer = observeFieldFocus(element('group'), { release: () => { calls.push('release'); observer.destroy(); }, leave: () => { calls.push('leave'); } }); observers.push(observer); return calls; };
    element('year').focus(); const byKey = end(); await settle(); element('next').focus(); await settle(); expect(byKey).toEqual(['release']);
    element('year').focus(); const byPress = end(); await settle(); press('next'); const timers = vi.spyOn(window, 'setTimeout'); send('next', 'mouseup'); expect(timers).not.toHaveBeenCalled(); await settle(); expect(byPress).toEqual(['release']);
    element('year').focus(); const byScript = end(); await settle(); press('group'); send('group', 'mouseup'); await settle(); expect(byScript).toEqual(['release']);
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
