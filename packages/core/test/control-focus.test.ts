import { afterEach, describe, expect, it, vi } from 'vitest';
import { focusContent, getGroupControl, observeScriptFocus, replaceFocus } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const page = (html: string) => { document.body.innerHTML = html; };
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
/** The browser moves the focus of the reader without a call of `focus()` on the element. */
const reach = (element: HTMLElement) => HTMLElement.prototype.focus.call(element);

describe('getGroupControl', () => {
  const control = (id: string) => getGroupControl(byId(id))?.id ?? null;
  it('[CONTROL-FOCUS-01] finds the checked radio, else the first control that is not disabled, and never the group itself', () => {
    page('<fieldset id="group" tabindex="-1"><input type="radio" name="a" id="a1" disabled><input type="radio" name="a" id="a2"><input type="radio" name="a" id="a3"></fieldset>');
    expect(control('group')).toBe('a2'); byId<HTMLInputElement>('a3').checked = true; expect(control('group')).toBe('a3');
    byId<HTMLFieldSetElement>('group').disabled = true; expect(control('group')).toBeNull();
  });
  it('[CONTROL-FOCUS-01] passes over the hidden constraint of a group of buttons', () => {
    page('<fieldset id="group"><input type="checkbox" tabindex="-1" aria-hidden="true" id="constraint"><button id="off" disabled></button><button id="on"></button></fieldset>');
    expect(control('group')).toBe('on');
  });
});

describe('focusContent', () => {
  it('[CONTROL-FOCUS-02] gives a title the focus with the options of the caller, and takes the attribute back when the focus leaves', () => {
    page('<h1 id="title">Requests</h1><button id="next"></button>'); const focus = vi.spyOn(byId('title'), 'focus');
    focusContent(byId('title'), { preventScroll: true }); expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(byId('title')); expect(byId('title').getAttribute('tabindex')).toBe('-1');
    byId('next').focus(); expect(byId('title').hasAttribute('tabindex')).toBe(false);
  });
  it('[CONTROL-FOCUS-02] ends earlier on request, and leaves a tabindex of the application alone', () => {
    page('<h1 id="title">Requests</h1><section id="own" tabindex="-1"></section>');
    const end = focusContent(byId('title')); end(); expect(byId('title').hasAttribute('tabindex')).toBe(false);
    focusContent(byId('own'))(); expect(document.activeElement).toBe(byId('own')); expect(byId('own').getAttribute('tabindex')).toBe('-1');
  });
  it('[CONTROL-FOCUS-02] leaves nothing behind on an element that hands its focus on', () => {
    page('<section id="results"><h2 id="title" tabindex="-1">Results</h2></section>'); replaceFocus(byId('results'), (_native, options) => byId('title').focus(options));
    focusContent(byId('results')); expect(document.activeElement).toBe(byId('title')); expect(byId('results').hasAttribute('tabindex')).toBe(false);
  });
});

describe('replaceFocus', () => {
  it('[CONTROL-FOCUS-03] gives one element its own focus() and the native one back', () => {
    page('<fieldset id="group"><input id="field"></fieldset><fieldset id="other"></fieldset>'); const seen = vi.fn();
    const restore = replaceFocus(byId('group'), (_native, options) => { seen(options); byId('field').focus(options); });
    byId('group').focus({ preventScroll: true }); expect(seen).toHaveBeenCalledWith({ preventScroll: true }); expect(document.activeElement).toBe(byId('field'));
    expect(byId('other').focus).toBe(HTMLElement.prototype.focus); restore(); expect(Object.hasOwn(byId('group'), 'focus')).toBe(false);
  });
  it('[CONTROL-FOCUS-03] gives back the method of the application, and leaves one that came later', () => {
    page('<input id="field">'); const own = vi.fn(), later = vi.fn(), field = byId('field'); field.focus = own;
    const restore = replaceFocus(field, (native, options) => native(options)); field.focus(); expect(own).toHaveBeenCalledTimes(1); restore(); expect(field.focus).toBe(own);
    const second = replaceFocus(field, native => native()); field.focus = later; second(); expect(field.focus).toBe(later);
  });
});

describe('observeScriptFocus', () => {
  it('[CONTROL-FOCUS-04] tells the focus of a script from that of the reader', () => {
    page('<input id="field"><button id="next"></button>'); const field = byId('field'), script = observeScriptFocus(field), seen: boolean[] = [];
    field.addEventListener('focus', () => { seen.push(script.active); });
    field.focus(); expect(document.activeElement).toBe(field); byId('next').focus(); reach(field); expect(seen).toEqual([true, false]); expect(script.active).toBe(false);
    script.destroy(); byId('next').focus(); field.focus(); expect(seen).toEqual([true, false, false]); expect(field.focus).toBe(HTMLElement.prototype.focus);
  });
  it('[CONTROL-FOCUS-04] ends when the native method throws', () => {
    page('<input id="field">'); const field = byId('field'); field.focus = () => { throw new Error('no'); };
    const script = observeScriptFocus(field); expect(() => field.focus()).toThrow('no'); expect(script.active).toBe(false);
  });
});
