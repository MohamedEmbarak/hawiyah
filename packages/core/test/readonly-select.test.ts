import { afterEach, describe, expect, it, vi } from 'vitest';
import { observeReadonlySelect } from '../src/internal.js';

const observers: { destroy(): void }[] = [];
afterEach(() => { observers.splice(0).forEach(observer => observer.destroy()); document.body.replaceChildren(); });
const options = '<option value="riyadh">Riyadh</option><option value="jeddah" selected>Jeddah</option><option value="tabuk">Tabuk</option>';
function open(attributes = 'data-hw-readonly="true" aria-readonly="true"', content = options): HTMLSelectElement {
  document.body.innerHTML = `<form><select name="city" class="hw-select" ${attributes}>${content}</select><button>Send</button></form>`;
  const select = document.querySelector('select')!; observers.push(observeReadonlySelect(select)); return select;
}
const key = (select: HTMLElement, name: string, init: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }); select.dispatchEvent(event); return event.defaultPrevented; };
/** The pointer goes down with its own event first; jsdom has none with a `pointerType`. */
const point = (select: HTMLElement, pointerType: string) => select.dispatchEvent(Object.assign(new MouseEvent('pointerdown', { bubbles: true }), { pointerType }));
const press = (select: HTMLElement, init: MouseEventInit = {}) => { const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, ...init }); select.dispatchEvent(event); return event.defaultPrevented; };
/** A picker opened all the same: the browser sets the value and sends both events. */
const pick = (select: HTMLSelectElement, value: string) => { select.value = value; for (const type of ['input', 'change']) select.dispatchEvent(new Event(type, { bubbles: true })); };

describe('observeReadonlySelect', () => {
  it('[READONLY-SELECT-01] stops the keys that open the list or change the value, and leaves all others free', () => {
    const select = open();
    for (const name of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', ' ', 'Enter', 'F4', 'r', 'R', '1', '\u0631']) expect(key(select, name), name).toBe(true);
    for (const name of ['ArrowUp', 'ArrowDown']) expect(key(select, name, { altKey: true }), `Alt+${name}`).toBe(true);
    for (const name of ['Tab', 'Escape', 'F5', 'F12', 'Shift', 'Alt', 'ContextMenu']) expect(key(select, name), name).toBe(false);
    expect(key(select, 'Tab', { shiftKey: true })).toBe(false);
    for (const init of [{ ctrlKey: true }, { metaKey: true }]) for (const name of ['r', 'c', 'End', 'ArrowDown']) expect(key(select, name, init), name).toBe(false);
    // The browser goes back with this one, and a letter with Alt is an access key.
    expect(key(select, 'ArrowLeft', { altKey: true })).toBe(false); expect(key(select, 'r', { altKey: true })).toBe(false);
  });

  it('[READONLY-SELECT-02] focuses the select with the mouse and keeps its list closed, and does not focus it with a finger or a pen', () => {
    const select = open();
    point(select, 'mouse'); expect(press(select)).toBe(true); expect(document.activeElement).toBe(select); select.blur();
    for (const type of ['touch', 'pen']) { point(select, type); expect(press(select), type).toBe(true); expect(document.activeElement, type).toBe(document.body); }
    // The context menu of the other button stays, and so does the scrolling of a finger that has moved the page.
    expect(press(select, { button: 2 })).toBe(false);
    const touch = (cancelable: boolean) => { const event = new Event('touchend', { bubbles: true, cancelable }); select.dispatchEvent(event); return event.defaultPrevented; };
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {}); expect(touch(true)).toBe(true); expect(touch(false)).toBe(false); expect(warn).not.toHaveBeenCalled(); warn.mockRestore();
  });

  it('[READONLY-SELECT-03] takes a choice back before any handler of the application hears of it', () => {
    const select = open(), heard = vi.fn(); for (const target of [document.body, select.form!, select]) for (const type of ['input', 'change']) for (const capture of [true, false]) target.addEventListener(type, heard, capture);
    pick(select, 'tabuk'); expect(select.value).toBe('jeddah'); expect(heard).not.toHaveBeenCalled(); expect(new FormData(select.form!).get('city')).toBe('jeddah');
    // Another field of the form is not touched.
    const other = document.createElement('input'); select.form!.append(other); other.dispatchEvent(new Event('input', { bubbles: true })); expect(heard).toHaveBeenCalled();
  });

  it('[READONLY-SELECT-04] does nothing while the select can be changed, and follows the attribute at once', () => {
    const select = open(''), heard = vi.fn(); select.addEventListener('change', heard);
    expect(key(select, 'ArrowDown')).toBe(false); expect(press(select)).toBe(false); pick(select, 'tabuk'); expect(select.value).toBe('tabuk'); expect(heard).toHaveBeenCalledTimes(1);
    select.dataset.hwReadonly = 'true'; expect(key(select, 'ArrowDown')).toBe(true); pick(select, 'riyadh'); expect(select.value).toBe('tabuk');
    select.dataset.hwReadonly = 'false'; expect(key(select, 'ArrowDown')).toBe(false); pick(select, 'riyadh'); expect(select.value).toBe('riyadh'); expect(heard).toHaveBeenCalledTimes(2);
  });

  it('[READONLY-SELECT-05] keeps the value that the application wrote last, with refresh or before the next touch of the reader', () => {
    const select = open(), observer = observers[0] as ReturnType<typeof observeReadonlySelect>;
    select.value = 'riyadh'; observer.refresh(); pick(select, 'tabuk'); expect(select.value).toBe('riyadh');
    // Each of them is the first sign of the reader.
    for (const begin of [() => select.focus(), () => point(select, 'touch'), () => key(select, 'Tab')]) { select.value = 'tabuk'; begin(); pick(select, 'jeddah'); expect(select.value).toBe('tabuk'); select.value = 'riyadh'; observer.refresh(); }
  });

  it('[READONLY-SELECT-06] keeps the default value after a reset, also in a form that took the place of the first one', async () => {
    const select = open(); select.value = 'tabuk'; (observers[0] as ReturnType<typeof observeReadonlySelect>).refresh();
    select.form!.reset(); await Promise.resolve(); expect(select.value).toBe('jeddah'); pick(select, 'tabuk'); expect(select.value).toBe('jeddah');
    const next = document.createElement('form'); next.id = 'next'; document.body.append(next); select.setAttribute('form', 'next'); select.value = 'tabuk'; next.reset(); await Promise.resolve(); pick(select, 'riyadh'); expect(select.value).toBe('jeddah');
  });

  it('[READONLY-SELECT-07] finds the value again in options that a framework has made anew, and keeps none and several', () => {
    const select = open(); select.innerHTML = options.replace(' selected', ''); pick(select, 'tabuk'); expect(select.value).toBe('jeddah');
    const empty = open(); empty.selectedIndex = -1; (observers.at(-1) as ReturnType<typeof observeReadonlySelect>).refresh(); pick(empty, 'tabuk'); expect(empty.selectedIndex).toBe(-1);
    const several = open('multiple data-hw-readonly="true"', '<option selected>a</option><option>b</option><option selected>c</option>'); several.options[0]!.selected = false; several.options[1]!.selected = true; several.dispatchEvent(new Event('change', { bubbles: true }));
    expect([...several.selectedOptions].map(option => option.value)).toEqual(['a', 'c']);
    // Two options with one value are still two.
    const twins = open(undefined, '<option value="x">First</option><option value="x" selected>Second</option><option value="y">Third</option>'); pick(twins, 'y'); expect(twins.selectedIndex).toBe(1);
  });

  it('[READONLY-SELECT-08] ends with destroy, and leaves the select as it was authored', () => {
    const select = open(), authored = select.outerHTML, observer = observers.pop()! as ReturnType<typeof observeReadonlySelect>;
    expect(select.outerHTML).toBe(authored); observer.destroy(); observer.destroy(); observer.refresh();
    expect(key(select, 'ArrowDown')).toBe(false); expect(press(select)).toBe(false); pick(select, 'tabuk'); expect(select.value).toBe('tabuk'); expect(select.outerHTML).toBe(authored);
  });

  it('[READONLY-SELECT-09] guards a select in a shadow tree and one that is connected later', () => {
    const host = document.createElement('div'); document.body.append(host); const shadow = host.attachShadow({ mode: 'open' }), heard = vi.fn(); shadow.innerHTML = `<select data-hw-readonly="true">${options}</select>`;
    const inside = shadow.querySelector('select')!; inside.addEventListener('change', heard); observers.push(observeReadonlySelect(inside)); pick(inside, 'tabuk'); expect(inside.value).toBe('jeddah');
    const wrapper = document.createElement('div'); wrapper.innerHTML = shadow.innerHTML; const late = wrapper.querySelector('select')!; late.addEventListener('change', heard); observers.push(observeReadonlySelect(late)); document.body.append(wrapper);
    pick(late, 'riyadh'); expect(late.value).toBe('jeddah'); expect(heard).not.toHaveBeenCalled();
  });
});
