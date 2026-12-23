import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { observeScrollableBody, observeVisibleArea } from '../src/internal.js';
import { countListeners, FakeResizeObserver, report, stubObservers, watched } from './fixtures/layout';

let ends: Array<() => void> = []; const frame = () => vi.advanceTimersByTime(20);
beforeEach(() => { vi.useFakeTimers(); stubObservers(); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); });
const size = (element: Element, properties: Record<string, number>) => { for (const [name, value] of Object.entries(properties)) Object.defineProperty(element, name, { configurable: true, writable: true, value }); };

describe('observeVisibleArea', () => {
  /** A window of 800 pixels, of which `visualViewport` shows a part. */
  function overlay(visualInit: Partial<{ height: number; offsetTop: number; scale: number }> = {}) {
    const visual = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1, ...visualInit }); vi.stubGlobal('visualViewport', visual); vi.stubGlobal('innerHeight', 800); vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    const element = document.createElement('div'); element.innerHTML = '<button>Button</button><input>'; document.body.append(element); const stop = observeVisibleArea(element); ends.push(stop);
    const change = (next: Partial<typeof visual>, type = 'resize') => { Object.assign(visual, next); visual.dispatchEvent(new Event(type)); };
    return { element, visual, change, stop, sizes: () => [element.style.getPropertyValue('--hw-visible-block-size'), element.style.getPropertyValue('--hw-keyboard-inset')] };
  }
  it('[VISIBLE-01] writes the height that is left and how much the keyboard covers, at once and then once per frame', () => {
    const { change, sizes } = overlay(); expect(sizes()).toEqual(['800px', '0px']); change({ height: 500 }); change({ height: 480.5 }); expect(sizes()).toEqual(['800px', '0px']); expect(vi.getTimerCount()).toBe(1); frame(); expect(sizes()).toEqual(['480.5px', '319.5px']);
    // The browser has moved the window up a little to show the field.
    change({ offsetTop: 100 }, 'scroll'); frame(); expect(sizes()).toEqual(['480.5px', '219.5px']); change({ height: 800, offsetTop: 0 }); frame(); expect(sizes()).toEqual(['800px', '0px']);
  });
  it('[VISIBLE-01] ignores a pinch zoom', () => { const { change, sizes } = overlay(); change({ height: 500 }); frame(); change({ scale: 2, height: 250, offsetTop: 100 }); frame(); expect(sizes()).toEqual(['500px', '300px']); change({ scale: 1, height: 800, offsetTop: 0 }); frame(); expect(sizes()).toEqual(['800px', '0px']); expect(overlay({ scale: 3, height: 266 }).sizes()).toEqual(['', '']); });
  it('[VISIBLE-01] a horizontal scroll bar is no keyboard, and the inset is never negative', () => {
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(785); const { change, sizes } = overlay({ height: 785 }); vi.mocked(Object.getOwnPropertyDescriptor(document.documentElement, 'clientHeight')!.get!).mockReturnValue(785); change({}); frame(); expect(sizes()).toEqual(['785px', '0px']); change({ height: 500, offsetTop: 400 }); frame(); expect(sizes()).toEqual(['500px', '0px']);
  });
  it('[VISIBLE-02] brings the field with the focus back into view when the keyboard comes up, after the new size is written', () => {
    const { element, change, sizes } = overlay(); const field = element.querySelector('input')!; const calls: unknown[] = []; const note = (name: string) => (options: unknown) => calls.push([name, options, sizes()[1]]);
    field.scrollIntoView = note('field') as typeof field.scrollIntoView; const button = element.querySelector('button')!; button.scrollIntoView = note('button') as typeof button.scrollIntoView; const outside = document.createElement('input'); outside.scrollIntoView = note('outside') as typeof outside.scrollIntoView; document.body.append(outside);
    field.focus(); change({ height: 500 }); frame(); expect(calls).toEqual([['field', { block: 'nearest', inline: 'nearest', behavior: 'instant' }, '300px']]); change({ height: 600 }); frame(); change({ offsetTop: 10 }, 'scroll'); frame(); expect(calls).toHaveLength(1);
    change({ height: 800, offsetTop: 0 }); frame(); button.focus(); change({ height: 500 }); frame(); change({ height: 800 }); frame(); outside.focus(); change({ height: 500 }); frame(); expect(calls).toHaveLength(1);
  });
  it('[VISIBLE-02] removes both values at the end and leaves nothing behind; without visualViewport it writes nothing', () => {
    const left = countListeners(); const { element, change, stop } = overlay(); change({ height: 500 }); stop(); stop(); expect(element.hasAttribute('style')).toBe(false); expect(left()).toEqual([]); expect(vi.getTimerCount()).toBe(0);
    vi.stubGlobal('visualViewport', undefined); observeVisibleArea(element)(); expect(element.hasAttribute('style')).toBe(false); expect(left()).toEqual([]);
  });
});

describe('observeScrollableBody', () => {
  function dialog(content = '<p>Text</p>', { attributes = '', titleId = 'title' as string | null, overflow = true, tag = 'dialog' } = {}) {
    document.body.insertAdjacentHTML('beforeend', `<${tag}><h2 id="title">Title</h2><div class="body" ${attributes}>${content}</div><button>Close</button></${tag}>`); const root = document.body.lastElementChild as HTMLElement; const body = root.querySelector<HTMLElement>('.body')!;
    size(body, { clientHeight: 200, scrollHeight: overflow ? 900 : 200, clientWidth: 300, scrollWidth: 300, scrollTop: 0 }); const stop = observeScrollableBody(body, titleId); ends.push(stop); return { root, body, stop, state: () => ['tabindex', 'role', 'aria-labelledby'].map(name => body.getAttribute(name)) };
  }
  const change = (body: HTMLElement, properties: Record<string, number>) => { size(body, properties); report(FakeResizeObserver, [body]); frame(); };
  const stop = ['0', 'group', 'title']; const none = [null, null, null];
  it('[VISIBLE-03] is a tab stop with the name of the dialog while it overflows and holds nothing that Tab reaches', () => {
    const { body, state } = dialog(); expect(state()).toEqual(stop); change(body, { scrollHeight: 201 }); expect(state()).toEqual(none); change(body, { scrollHeight: 202 }); expect(state()).toEqual(stop); change(body, { scrollHeight: 200, scrollWidth: 500 }); expect(state()).toEqual(stop); expect(dialog('<p>Text</p>', { overflow: false }).state()).toEqual(none);
  });
  it('[VISIBLE-03] is none while Tab reaches something inside', () => {
    for (const content of ['<button>A</button>', '<a href="#">A</a>', '<input>', '<select></select>', '<textarea></textarea>', '<div tabindex="0">A</div>', '<details><summary>A</summary></details>', '<div contenteditable="true">A</div>']) expect(dialog(content).state(), content).toEqual(none);
    for (const content of ['<button disabled>A</button>', '<fieldset disabled><input></fieldset>', '<a>A</a>', '<input type="hidden">', '<div tabindex="-1">A</div>', '<div hidden><button>A</button></div>', '<div inert><button>A</button></div>', '<button tabindex="-1">A</button>']) expect(dialog(content).state(), content).toEqual(stop);
  });
  it('[VISIBLE-03] asks the browser whether a control is shown', () => { const check = vi.fn(() => false); Object.assign(Element.prototype, { checkVisibility: check }); try { expect(dialog('<button>A</button>').state()).toEqual(stop); expect(check).toHaveBeenCalledWith({ visibilityProperty: true }); check.mockReturnValue(true); expect(dialog('<button>A</button>').state()).toEqual(none); } finally { delete (Element.prototype as unknown as { checkVisibility?: unknown }).checkVisibility; } });
  it('[VISIBLE-03] follows content that comes, goes and becomes unavailable', async () => {
    const { body, state } = dialog(); const settle = async () => { await Promise.resolve(); frame(); }; const button = document.createElement('button'); body.firstElementChild!.append(button); await settle(); expect(state()).toEqual(none); button.disabled = true; await settle(); expect(state()).toEqual(stop); button.disabled = false; await settle(); expect(state()).toEqual(none); button.remove(); await settle(); expect(state()).toEqual(stop);
    const paragraph = document.createElement('p'); size(body, { scrollHeight: 200 }); body.append(paragraph); await settle(); expect(state()).toEqual(none); size(body, { scrollHeight: 900 }); report(FakeResizeObserver, [paragraph]); frame(); expect(state()).toEqual(stop);
  });
  it('[VISIBLE-03] keeps the tab stop while it has the focus', () => { const { body, state } = dialog(); body.focus(); change(body, { scrollHeight: 200 }); expect(state()).toEqual(stop); expect(document.activeElement).toBe(body); document.querySelector<HTMLElement>('dialog > button')!.focus(); frame(); expect(state()).toEqual(none); });
  it('[VISIBLE-03] keeps the role and the name of the application, and gives an own tabindex back', () => {
    const { body, state, stop: end } = dialog('<p>Text</p>', { attributes: 'tabindex="-1" role="region" aria-label="Terms"' }); expect(state()).toEqual(['0', 'region', null]); change(body, { scrollHeight: 200 }); expect(state()).toEqual(['-1', 'region', null]); change(body, { scrollHeight: 900 }); end(); expect(state()).toEqual(['-1', 'region', null]); expect(body.getAttribute('aria-label')).toBe('Terms');
    expect(dialog('<p>Text</p>', { titleId: null }).state()).toEqual(['0', 'group', null]); expect(dialog('<p>Text</p>', { attributes: 'aria-labelledby="other"' }).state()).toEqual(['0', 'group', 'other']);
  });
  it('[VISIBLE-04] marks the dialog while its body is scrolled', () => {
    for (const tag of ['dialog', 'div role="dialog"']) { const { root, body, stop: end } = dialog('<p>Text</p>', { tag }); const marked = () => root.hasAttribute('data-hw-body-scrolled'); expect(marked()).toBe(false); body.scrollTop = 1; body.dispatchEvent(new Event('scroll')); expect(marked()).toBe(false); frame(); expect(marked()).toBe(true); body.scrollTop = 0; body.dispatchEvent(new Event('scroll')); frame(); expect(marked()).toBe(false); body.scrollTop = 50; body.dispatchEvent(new Event('scroll')); frame(); end(); expect(marked()).toBe(false); document.body.replaceChildren(); }
  });
  it('[VISIBLE-05] says on the dialog whether the body is wider than it shows, because then a finger scrolls it', () => {
    const { root, body, stop: end } = dialog('<table></table><button>Next</button>'); const wide = () => root.hasAttribute('data-hw-body-wide'); expect(wide()).toBe(false); change(body, { scrollWidth: 301 }); expect(wide()).toBe(false);
    change(body, { scrollWidth: 500 }); expect(wide()).toBe(true); change(body, { scrollWidth: 300 }); expect(wide()).toBe(false); change(body, { scrollWidth: 500 }); end(); expect(wide()).toBe(false);
  });
  it('[VISIBLE-04] leaves nothing behind', () => { const left = countListeners(); const { body, state, stop: end } = dialog(); body.dispatchEvent(new Event('scroll')); end(); end(); expect(state()).toEqual(none); expect(left()).toEqual([]); expect(watched()).toBe(0); expect(vi.getTimerCount()).toBe(0); });
});
