import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRovingFocus } from '../src/internal.js';
import type { RovingFocusOptions } from '../src/internal.js';

const observers: { destroy(): void }[] = [];
afterEach(() => { observers.splice(0).forEach(observer => observer.destroy()); vi.restoreAllMocks(); document.body.replaceChildren(); document.dir = ''; });

const element = (id: string) => document.getElementById(id)!;
/** The ids of the controls that Tab stops at. */
const stops = () => [...document.querySelectorAll<HTMLElement>('#bar :is(a, button, input, select, textarea, [tabindex])')].filter(control => control.tabIndex >= 0 && !control.matches(':disabled') && !control.closest('[hidden], [inert]')).map(control => control.id);
const focusedId = () => document.activeElement?.id || document.activeElement?.localName;
function key(name: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, composed: true, ...init });
  document.activeElement!.dispatchEvent(event);
  return event;
}
/** The ids that a row of keys leads to. */
const path = (...keys: string[]) => keys.map(name => { key(name); return focusedId(); });
/** The mutation observer answers in a microtask. */
const noticed = () => new Promise(resolve => { setTimeout(resolve, 0); });
function bar(content: string, options?: RovingFocusOptions) {
  document.body.innerHTML = `<button id="before">Before</button><div id="bar" role="toolbar">${content}</div><button id="after">After</button>`;
  const roving = createRovingFocus(element('bar'), options); observers.push(roving);
  return roving;
}
const three = '<button id="a">A</button><a id="b" href="#b">B</a><button id="c">C</button>';

describe('createRovingFocus', () => {
  it('[ROVING-01] makes the controls one tab stop: at first the first, then the one that had the focus last', () => {
    bar(three); expect(stops()).toEqual(['a']);
    expect(['a', 'b', 'c'].map(id => element(id).getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    element('c').focus(); expect(stops()).toEqual(['c']);
    element('after').focus(); expect(stops()).toEqual(['c']);
  });

  it('[ROVING-01] starts with the control that has the focus already', () => {
    document.body.innerHTML = `<div id="bar">${three}</div>`; element('b').focus();
    observers.push(createRovingFocus(element('bar'))); expect(stops()).toEqual(['b']); expect(focusedId()).toBe('b');
  });

  it('[ROVING-02] moves with Left and Right as the reader sees them, and with Home and End', () => {
    bar(three); element('a').focus();
    expect(path('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End')).toEqual(['b', 'c', 'a', 'c', 'a', 'c']); expect(stops()).toEqual(['c']);
    document.dir = 'rtl'; element('bar').style.direction = 'rtl'; element('a').focus();
    expect(path('ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight')).toEqual(['b', 'c', 'b', 'a', 'c']);
  });

  it('[ROVING-02] moves with Up and Down in the vertical form, and stays at the ends without loop', () => {
    bar(three, { orientation: 'vertical', loop: false }); element('a').focus();
    expect(path('ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowLeft')).toEqual(['a', 'b', 'c', 'c', 'c', 'c']);
  });

  it('[ROVING-02] prevents the keys that it uses, also at an end, and leaves every other key and modifier to the page', () => {
    bar(three, { loop: false }); element('a').focus();
    for (const name of ['ArrowLeft', 'Home', 'ArrowRight', 'End']) expect(key(name).defaultPrevented, name).toBe(true);
    for (const name of ['ArrowUp', 'ArrowDown', 'Tab', 'Enter', ' ', 'Escape', 'PageDown', 'x']) expect(key(name).defaultPrevented, name).toBe(false);
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey']) expect(key('Home', { [modifier]: true }).defaultPrevented, modifier).toBe(false);
    expect(focusedId()).toBe('c');
    element('after').focus(); expect(key('Home').defaultPrevented).toBe(false);
  });

  it('[ROVING-03] reads both options at every key', () => {
    const options: RovingFocusOptions = { orientation: 'horizontal', loop: true };
    bar(three, options); element('c').focus(); options.loop = false; expect(path('ArrowRight')).toEqual(['c']);
    options.orientation = 'vertical'; expect(path('ArrowLeft', 'ArrowUp')).toEqual(['c', 'b']);
  });

  it('[ROVING-04] leaves a text field its keys until an arrow stands at the edge of the text without a selection', () => {
    bar('<button id="a">A</button><input id="t" value="abc"><button id="c">C</button>'); const field = element('t') as HTMLInputElement;
    field.focus();
    field.setSelectionRange(1, 1); expect(key('ArrowRight').defaultPrevented).toBe(false); expect(key('ArrowLeft').defaultPrevented).toBe(false); expect(focusedId()).toBe('t');
    field.setSelectionRange(3, 3); expect(key('ArrowLeft').defaultPrevented).toBe(false); expect(key('Home').defaultPrevented).toBe(false); expect(key('End').defaultPrevented).toBe(false); expect(focusedId()).toBe('t');
    field.setSelectionRange(0, 3); expect(path('ArrowRight', 'ArrowLeft')).toEqual(['t', 't']);
    field.setSelectionRange(3, 3); expect(path('ArrowRight')).toEqual(['c']);
    field.focus(); field.setSelectionRange(0, 0); expect(path('ArrowRight', 'ArrowLeft')).toEqual(['t', 'a']);
    field.value = ''; field.focus(); expect(path('ArrowRight')).toEqual(['c']);
  });

  it('[ROVING-04] reads the edge in the direction of the field, and the neighbour in the direction of the bar', () => {
    bar('<button id="a">A</button><input id="t" value="abc"><button id="c">C</button>'); element('bar').style.direction = 'rtl';
    const field = element('t') as HTMLInputElement; field.style.direction = 'ltr';
    // Left moves the caret of Latin text to its start, and in a bar that runs from right to left the next control is there.
    field.focus(); field.setSelectionRange(3, 3); expect(path('ArrowLeft')).toEqual(['t']);
    field.setSelectionRange(0, 0); expect(path('ArrowLeft')).toEqual(['c']);
    field.style.direction = 'rtl'; field.focus(); field.setSelectionRange(3, 3); expect(path('ArrowLeft')).toEqual(['c']);
  });

  it('[ROVING-04] leaves a read-only text field at once, because Safari moves no caret in it', () => {
    bar('<button id="a">A</button><input id="t" value="abc" readonly><button id="c">C</button>'); const field = element('t') as HTMLInputElement;
    field.focus(); field.setSelectionRange(0, 3); expect(path('ArrowRight')).toEqual(['c']); field.focus(); field.setSelectionRange(1, 1); expect(path('ArrowLeft')).toEqual(['a']);
  });

  it('[ROVING-04] leaves a number field its keys while it holds text that is no number, and Up and Down also while it is empty', () => {
    const options: RovingFocusOptions = {}; bar('<button id="a">A</button><input id="n" type="number"><button id="c">C</button>', options); const field = element('n') as HTMLInputElement;
    // The value of a field with "1e" is empty.
    Object.defineProperty(field, 'validity', { configurable: true, value: { badInput: true } }); field.focus(); expect(path('ArrowLeft')).toEqual(['n']);
    delete (field as Partial<HTMLInputElement>).validity; expect(path('ArrowLeft')).toEqual(['a']);
    options.orientation = 'vertical'; field.focus(); expect(path('ArrowUp', 'ArrowDown')).toEqual(['n', 'n']);
  });

  it('[ROVING-04] knows the controls that use arrow keys themselves, and those that are pressed', () => {
    bar('<input id="email" type="email" value="a@b.sa"><input id="range" type="range"><div id="edit" contenteditable="true" tabindex="0">x</div><input id="check" type="checkbox"><select id="choice"><option>1</option></select><textarea id="area">ab</textarea>');
    for (const id of ['email', 'range', 'edit']) { element(id).focus(); expect(path('ArrowRight', 'Home'), id).toEqual([id, id]); }
    (element('email') as HTMLInputElement).value = ''; element('email').focus(); expect(path('ArrowRight')).toEqual(['range']);
    element('check').focus(); expect(path('ArrowRight', 'ArrowRight')).toEqual(['choice', 'area']);
    (element('area') as HTMLTextAreaElement).setSelectionRange(2, 2); expect(path('ArrowRight')).toEqual(['email']);
  });

  it('[ROVING-05] reaches a control that is unavailable with aria-disabled, and passes over a disabled one', () => {
    bar('<button id="a">A</button><button id="b" aria-disabled="true">B</button><button id="c" disabled>C</button><fieldset disabled><button id="d">D</button></fieldset><button id="e">E</button>');
    element('a').focus(); expect(path('ArrowRight', 'ArrowRight', 'ArrowRight')).toEqual(['b', 'e', 'a']);
  });

  it('[ROVING-05] leaves what a control has opened, and content that is no control, out of the bar', () => {
    bar(`<div><button id="a" aria-haspopup="menu">A</button><div role="menu"><button id="item" role="menuitem">Item</button></div></div>
      <div><button id="b">B</button><div class="hw-popover-panel" role="region"><a id="link" href="#x">Link</a></div></div>
      <div id="note" tabindex="-1">Note</div><div id="own" role="button" tabindex="0">Own</div><a id="text">Text</a>`);
    element('a').focus(); expect(path('ArrowRight', 'ArrowRight', 'ArrowRight')).toEqual(['b', 'own', 'a']);
    element('item').focus(); expect(key('ArrowRight').defaultPrevented).toBe(false); expect(focusedId()).toBe('item');
    expect(element('link').hasAttribute('tabindex')).toBe(false); expect(element('note').getAttribute('tabindex')).toBe('-1'); expect(element('a').tabIndex).toBe(0);
  });

  it('[ROVING-05] lets a control use a key first, also one whose framework listens above the bar', () => {
    bar(three); element('a').focus();
    // React hears the key at the container of the application.
    const above = (event: Event) => event.preventDefault(); document.body.addEventListener('keydown', above);
    expect(path('ArrowRight')).toEqual(['a']); document.body.removeEventListener('keydown', above); expect(path('ArrowRight')).toEqual(['b']);
  });

  it('[ROVING-06] notices controls that are added, hidden and shown', async () => {
    bar(three); element('b').focus();
    element('bar').insertAdjacentHTML('beforeend', '<button id="d">D</button>'); element('bar').insertAdjacentHTML('afterbegin', '<button id="z">Z</button>');
    await noticed(); expect(stops()).toEqual(['b']); expect(path('End', 'Home')).toEqual(['d', 'z']);
    element('a').hidden = true; element('c').setAttribute('inert', ''); expect(path('ArrowRight', 'ArrowRight')).toEqual(['b', 'd']);
    await noticed(); expect(element('a').hasAttribute('tabindex')).toBe(false);
    element('a').hidden = false; await noticed(); expect(element('a').getAttribute('tabindex')).toBe('-1');
  });

  it('[ROVING-06] notices a control that has moved into a menu, and one that comes back', async () => {
    bar(three); element('c').focus(); element('after').focus();
    const moved = { 'data-hw-overflow-hidden': 'true', 'aria-hidden': 'true', tabindex: '-1' };
    for (const [name, value] of Object.entries(moved)) element('c').setAttribute(name, value);
    await noticed(); expect(stops()).toEqual(['b']); element('b').focus(); expect(path('ArrowRight')).toEqual(['a']);
    for (const name of Object.keys(moved)) element('c').removeAttribute(name);
    await noticed(); expect(element('c').getAttribute('tabindex')).toBe('-1'); expect(path('ArrowLeft')).toEqual(['c']);
  });

  it.each([
    ['removed', (control: HTMLElement) => control.remove()],
    ['hidden', (control: HTMLElement) => { control.hidden = true; }],
    ['disabled', (control: HTMLElement) => { (control as HTMLButtonElement).disabled = true; }],
  ])('[ROVING-07] gives tab stop and focus to the control that takes the place of a focused one that was %s', async (_, change) => {
    bar('<button id="a">A</button><button id="b">B</button><button id="c">C</button>'); element('b').focus();
    change(element('b')); await noticed(); expect(focusedId()).toBe('c'); expect(stops()).toEqual(['c']);
    change(element('c')); await noticed(); expect(focusedId()).toBe('a'); expect(stops()).toEqual(['a']);
  });

  it('[ROVING-07] moves the tab stop alone when the focus was not lost with the control', async () => {
    bar('<button id="a">A</button><button id="b">B</button><button id="c">C</button>'); element('b').focus(); element('after').focus();
    element('b').remove(); await noticed(); expect(stops()).toEqual(['c']); expect(focusedId()).toBe('after');
    // A press on empty space has taken the focus before, so the removal has not.
    element('c').focus(); element('c').blur(); await noticed(); element('c').remove(); await noticed(); expect(stops()).toEqual(['a']); expect(focusedId()).toBe('body');
    // The application moves the focus itself.
    element('a').focus(); element('bar').insertAdjacentHTML('beforeend', '<button id="d">D</button>'); element('a').remove(); element('before').focus(); await noticed(); expect(stops()).toEqual(['d']); expect(focusedId()).toBe('before');
  });

  it('[ROVING-07] keeps its place while the bar is empty', async () => {
    bar('<button id="a">A</button><button id="b">B</button>'); element('b').focus(); element('after').focus();
    element('bar').replaceChildren(); await noticed(); element('bar').innerHTML = three; await noticed(); expect(stops()).toEqual(['b']);
  });

  it('[ROVING-08] asks the computed style while the bar is shown, and the attributes alone while it is hidden as a whole', () => {
    document.body.innerHTML = `<div id="bar">${three}</div>`; const rendered = new Map<Element, boolean>();
    for (const node of document.querySelectorAll('#bar, #bar *')) Object.assign(node, { checkVisibility: () => rendered.get(node) ?? true });
    let resized = () => {}; const observe = vi.fn(), disconnect = vi.fn();
    (document.defaultView as unknown as Record<string, unknown>).ResizeObserver = class { constructor(callback: () => void) { resized = callback; } observe = observe; disconnect = disconnect; };
    try {
      rendered.set(element('bar'), false); for (const id of ['a', 'b', 'c']) rendered.set(element(id), false);
      const roving = createRovingFocus(element('bar')); expect(stops()).toEqual(['a']); expect(observe).toHaveBeenCalledWith(element('bar'));
      // At another width the stylesheet shows the bar without its first control.
      rendered.set(element('bar'), true); rendered.set(element('b'), true); rendered.set(element('c'), true); resized(); expect(stops()).toEqual(['a', 'b']); expect(element('a').hasAttribute('tabindex')).toBe(false);
      roving.destroy(); expect(disconnect).toHaveBeenCalledTimes(1);
    } finally { delete (document.defaultView as unknown as Record<string, unknown>).ResizeObserver; }
  });

  it('[ROVING-09] gives the authored tabindex back, also one that the application wrote in the meantime', async () => {
    document.body.innerHTML = '<div id="bar"><button id="a" tabindex="-1">A</button><button id="b" tabindex="0">B</button><button id="c">C</button><button id="d">D</button></div>';
    const roving = createRovingFocus(element('bar')); expect(stops()).toEqual(['a']);
    element('c').setAttribute('tabindex', '3'); roving.refresh(); expect(element('c').getAttribute('tabindex')).toBe('-1');
    element('d').setAttribute('tabindex', '5'); const moved = element('b'); document.body.append(moved); await noticed(); expect(moved.getAttribute('tabindex')).toBe('0');
    roving.destroy(); expect(['a', 'c', 'd'].map(id => element(id).getAttribute('tabindex'))).toEqual(['-1', '3', '5']);
    element('a').focus(); expect(path('ArrowRight')).toEqual(['a']); roving.destroy(); roving.refresh(); expect(element('c').getAttribute('tabindex')).toBe('3');
  });

  it('[ROVING-10] works in a shadow tree', () => {
    const host = document.createElement('div'); document.body.append(host); const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<div>${three}</div>`;
    observers.push(createRovingFocus(root.querySelector('div')!)); const [a, b] = root.querySelectorAll<HTMLElement>('[id]'); a!.focus();
    a!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true })); expect(root.activeElement).toBe(b);
  });
});
