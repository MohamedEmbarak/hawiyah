import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTabs, enhance, getController, type HwControllerMap } from '../src/index.js';
import { hookMarkup, mistakes } from './fixtures/hook-markup.js';

type Name = keyof HwControllerMap;
/** Every hook: hook-types.test.ts compares the markup with the table of index.ts. */
const names = Object.keys(hookMarkup) as Name[];
const releases: (() => void)[] = [];
const started = (...options: Parameters<typeof enhance>) => { const release = enhance(...options); releases.push(release); return release; };
const mount = (html: string) => { document.body.innerHTML = html; };
const get = (selector: string, root: ParentNode = document) => root.querySelector<HTMLElement>(selector)!;
/** The markup of an element and what its controls hold, without the order of the attributes. */
const written = (node: Node): unknown => node.nodeType !== 1 ? node.textContent : [
  (node as Element).localName, [...(node as Element).attributes].map(({ name, value }) => `${name}=${value}`).sort(),
  'value' in node ? [node.value, (node as HTMLInputElement).checked, (node as HTMLInputElement).disabled] : [], [...node.childNodes].map(written)];
/** Until the observer has run and the check after the task as well. */
const settled = async () => { for (let turn = 0; turn < 2; turn++) await new Promise(resolve => setTimeout(resolve, 2)); };
const tabs = (id: string) => hookMarkup.tabs!(id).replace('</button></div>', `</button><button role="tab" id="${id}-tab-2" data-hw-value="fees" aria-controls="${id}-panel-2">Fees</button></div>`).replace(/<\/div>$/u, `<div role="tabpanel" id="${id}-panel-2">The fees</div></div>`);

let warned: ReturnType<typeof vi.spyOn>;
beforeEach(() => { warned = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { for (const release of releases.splice(0)) release(); vi.restoreAllMocks(); document.body.replaceChildren(); });

describe('every hook', () => {
  it('[ENHANCE-01] starts from its markup, is found by getController, and leaves the page as it was written', () => {
    mount(names.map(name => hookMarkup[name]!(`all-${name}`)).join(''));
    const before = written(document.body), onError = vi.fn();
    const release = started(document, { onError });
    expect(onError.mock.calls).toEqual([]);
    expect(warned.mock.calls).toEqual([]);
    for (const name of names) expect(getController(get(`[data-hw="${name}"]`), name)?.destroy, name).toBeTypeOf('function');
    release();
    expect(written(document.body)).toEqual(before);
    for (const name of names) expect(getController(get(`[data-hw="${name}"]`), name), name).toBeUndefined();
  });

  it.each(names)('[ENHANCE-02] %s: one mistake among ten keeps one element from starting, which stays as it was written', name => {
    const mistake = mistakes[name];
    mount(Array.from({ length: 10 }, (_, index) => { const markup = bare(name, `${name}-${index}`); return index === 4 && mistake ? markup.replace(...mistake) : markup; }).join(''));
    const elements = [...document.body.children] as HTMLElement[], broken = elements[4]!, before = written(broken), page = written(document.body);
    expect(elements).toHaveLength(10);
    // A controller that accepts whatever its element holds is stopped while it reads.
    if (!mistake) follow(broken, 1);
    const onError = vi.fn();
    const release = started(document, { onError });
    vi.restoreAllMocks();
    expect(onError.mock.calls).toEqual([[expect.any(Error), { element: broken, name }]]);
    expect(written(broken)).toEqual(before);
    expect(elements.map(element => !!getController(element, name))).toEqual(elements.map(element => element !== broken));
    release();
    expect(written(document.body)).toEqual(page);
  });

  it.each(names)('[ENHANCE-03] %s: an error in the middle of the start undoes what the controller had done', name => {
    mount(bare(name, name));
    const element = document.body.firstElementChild as HTMLElement, before = written(document.body);
    const attempt = (failing?: number) => {
      const followed = follow(element, failing), onError = vi.fn(), release = started(document, { onError });
      const result = { reads: followed.reads(), open: followed.open(), after: written(document.body), failed: onError.mock.calls.length };
      vi.restoreAllMocks(); release();
      return result;
    };
    const { reads } = attempt();
    // These two read nothing but the element itself, before they change it.
    expect(reads === 0).toBe(['dialog', 'drawer'].includes(name));
    // Each read of the markup is a place where a mistake can show. A calendar has thousands: forty of them, evenly.
    for (let read = 1; read <= reads; read += Math.max(1, Math.floor(reads / 40))) {
      const { failed, after, open } = attempt(read);
      expect([failed, open], `read ${read} of ${reads}`).toEqual([1, []]);
      expect(after, `read ${read} of ${reads}`).toEqual(before);
    }
  });
});

/** The markup of a hook without the classes for which enhance() also attends to a native control. */
const bare = (name: Name, id: string) => hookMarkup[name]!(id).replace(/\bhw-(?:input|textarea|select|checkbox|radio|switch|slider)(?=[ "])/gu, '');
/** Follows what a controller does with its element: one read of the markup can fail, and listeners and observers are counted. */
function follow(element: HTMLElement, failing = 0) {
  const open = new Map<object, string[]>(); let count = 0, inside = 0;
  const watch = <Owner extends object>(owner: Owner, name: keyof Owner & string, call: (target: object, values: unknown[]) => void) => {
    const original = owner[name] as (...values: unknown[]) => unknown;
    vi.spyOn(owner as Record<string, (...values: unknown[]) => unknown>, name).mockImplementation(function (this: object, ...values: unknown[]) {
      // jsdom looks for a selector with these methods too.
      if (!inside) call(this, values);
      inside++; try { return original.apply(this, values); } finally { inside--; }
    });
  };
  // data-hw-filled is written by the package itself, so no mistake can show there.
  const read = (target: object, [name]: unknown[]) => { if (name !== 'data-hw-filled' && element.contains(target as Node) && ++count === failing) throw new Error('This read fails.'); };
  for (const name of ['getAttribute', 'hasAttribute', 'querySelector', 'querySelectorAll', 'closest', 'matches'] as const) watch(Element.prototype, name, read);
  watch(Document.prototype, 'querySelectorAll', read);
  // The style of an element is no markup, and jsdom hides an error in the selectors that it compares for it.
  watch(window, 'getComputedStyle', () => {});
  const key = ([type, , options]: unknown[]) => `${String(type)} ${typeof options === 'object' ? !!(options as { capture?: boolean }).capture : !!options}`;
  watch(EventTarget.prototype, 'addEventListener', (target, values) => { open.set(target, [...open.get(target) ?? [], key(values)]); });
  watch(EventTarget.prototype, 'removeEventListener', (target, values) => {
    const left = open.get(target) ?? [], index = left.indexOf(key(values));
    if (index >= 0) left.splice(index, 1);
  });
  watch(MutationObserver.prototype, 'observe', target => { open.set(target, ['observer']); });
  watch(MutationObserver.prototype, 'disconnect', target => { open.delete(target); });
  return { reads: () => count, open: () => [...open.values()].flat() };
}

describe('an element that cannot start', () => {
  it('[ENHANCE-04] goes to the console with its hook and the element when the page gives no onError', () => {
    mount(`${tabs('a')}<div data-hw="tabs" id="broken"></div>${tabs('b')}`);
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    started(document);
    expect(error.mock.calls).toEqual([[expect.stringContaining('data-hw="tabs"'), get('#broken'), expect.any(Error)]]);
    expect([...document.querySelectorAll('[data-hw="tabs"]')].map(element => !!getController(element, 'tabs'))).toEqual([true, false, true]);
  });

  it('[ENHANCE-05] ends the start when the callback throws: everything is released and the error is passed on', () => {
    mount(`${tabs('a')}<label>Name <input class="hw-input"></label><div data-hw="tabs"></div>${tabs('b')}`);
    const before = written(document.body), mistake = new Error('A test wants to know.');
    expect(() => enhance(document, { onError: () => { throw mistake; } })).toThrow(mistake);
    expect(written(document.body)).toEqual(before);
    expect([...document.querySelectorAll('[data-hw]')].filter(element => getController(element, 'tabs'))).toEqual([]);
  });

  it('[ENHANCE-06] keeps what the native controls inside it can do without the controller', () => {
    mount('<form><fieldset data-hw="multi-select"><input class="hw-input" required aria-label="Find"></fieldset></form>');
    const onError = vi.fn(); started(document, { onError });
    expect(onError).toHaveBeenCalledTimes(1);
    get('input').dispatchEvent(new Event('invalid', { cancelable: true }));
    expect(get('input').getAttribute('aria-invalid')).toBe('true');
    expect(get('input').getAttribute('data-hw-filled')).toBe('false');
  });
});

describe('the texts, the language and the calendar of a later enhance', () => {
  // A server often writes the tag with an underscore, which Intl refuses.
  const wrong = 'ar_SA', right = 'ar-SA';
  const heading = () => get('.hw-calendar h3')?.textContent;

  it('[ENHANCE-14] a component that cannot take them is reported, and all others change', () => {
    mount(`${hookMarkup.calendar!('a').replace(' data-hw-locale="en-GB"', '')}${hookMarkup.pagination!('b').replace(/ data-hw-(?:page|go)-label="[^"]*"/gu, '')}`);
    const before = written(document.body), calendar = get('[data-hw="calendar"]'), page = () => get('[data-hw-page="1"]').getAttribute('aria-label');
    const release = started(document, { locale: 'en-GB', texts: { getPageLabel: 'Page {page}', goLabel: 'Go' } }), english = heading();
    const onError = vi.fn(), second = started(document, { locale: wrong, texts: { getPageLabel: 'صفحة {page}', goLabel: 'اذهب' }, onError });
    expect(onError.mock.calls).toEqual([[expect.any(RangeError), { element: calendar, name: 'calendar' }]]);
    expect([heading(), page()]).toEqual([english, 'صفحة 1']);

    // The console names the component when the page gives no onError.
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    started(document, { locale: 'en_GB' })();
    expect(error.mock.calls).toEqual(Array(2).fill([expect.stringContaining('data-hw="calendar"'), calendar, expect.any(RangeError)]));

    second(); expect([heading(), page()]).toEqual([english, 'Page 1']);
    getController(calendar, 'calendar')!.setMonth('2026-11-01'); expect(heading()).toBe('November 2026');
    release(); expect(written(document.body)).toEqual(before);
  });

  it('[ENHANCE-15] a calendar that waits for its language takes the right one after a wrong one, and leaves nothing of a start that fails', () => {
    const waiting = (name: Name, id: string, more = '') => hookMarkup[name]!(id).replace(' data-hw-locale="en-GB"', more);
    mount(`${waiting('calendar', 'a')}${waiting('date-picker', 'b')}${waiting('calendar', 'c', ' data-hw-weekday-format="tiny"')}`);
    const before = written(document.body), drawn = () => [...document.querySelectorAll('.hw-calendar')].map(calendar => calendar.querySelectorAll('.hw-calendar-months h3').length), onError = vi.fn();
    const release = started(document), second = started(document, { locale: wrong, onError });
    expect(onError.mock.calls.map(([, { name }]) => name)).toEqual(['calendar', 'date-picker', 'calendar']);
    expect([drawn(), document.querySelector('.hw-calendar-months')]).toEqual([[0, 0, 0], null]);
    // Intl has no weekday format of that name, which shows when the third calendar is drawn.
    second(); onError.mockClear(); const third = started(document, { locale: right, onError });
    expect(onError.mock.calls).toEqual([[expect.any(RangeError), { element: get('[data-hw-weekday-format]'), name: 'calendar' }]]);
    expect([drawn(), document.querySelectorAll('.hw-calendar-months').length]).toEqual([[1, 1, 0], 2]);
    third(); release(); expect(written(document.body)).toEqual(before);
  });

  it('[ENHANCE-16] ends with the start that a callback stops, so the next start is not disturbed', () => {
    mount(hookMarkup.calendar!('a').replace(' data-hw-locale="en-GB"', ''));
    const release = started(document, { locale: 'en-GB' }), english = heading(), mistake = new Error('A test wants to know.');
    expect(() => enhance(document, { locale: wrong, onError: () => { throw mistake; } })).toThrow(mistake);
    expect(heading()).toBe(english); release();
    // Without a language the calendar waits for one again: nothing is left of the wrong one.
    const onError = vi.fn(); started(document, { onError });
    expect([onError.mock.calls, heading()]).toEqual([[], undefined]);
  });
});

describe('observe', () => {
  it('[ENHANCE-07] starts hooks and native controls in content that is added, nested hooks too, and releases what is removed', async () => {
    mount('<main></main>');
    const main = get('main'), onError = vi.fn(), release = started(document, { observe: true, onError });
    main.innerHTML = `<section>${hookMarkup.dialog!('request').replace('<p>', `${tabs('inner')}<input class="hw-input" aria-label="Name"><p>`)}</section>${hookMarkup.accordion!('fees')}<div data-hw="tabs" id="broken"></div>`;
    const section = get('section'), dialog = get('dialog'), inner = get('[data-hw="tabs"]'), accordion = get('[data-hw="accordion"]');
    expect(getController(inner, 'tabs')).toBeUndefined();
    await settled();
    expect(getController(dialog, 'dialog')).toBeDefined();
    expect(getController(inner, 'tabs')?.value).toBe('data');
    expect(getController(accordion, 'accordion')).toBeDefined();
    expect(get('input').getAttribute('data-hw-filled')).toBe('false');
    expect(onError.mock.calls).toEqual([[expect.any(Error), { element: get('#broken'), name: 'tabs' }]]);

    inner.remove(); await settled();
    expect([getController(inner, 'tabs'), !!getController(dialog, 'dialog')]).toEqual([undefined, true]);
    const control = get('input');
    section.remove(); await settled();
    expect(getController(dialog, 'dialog')).toBeUndefined();
    expect(control.hasAttribute('data-hw-filled')).toBe(false);
    expect(getController(accordion, 'accordion')).toBeDefined();

    main.append(section, inner); await settled();
    expect([getController(dialog, 'dialog'), getController(inner, 'tabs')].map(Boolean)).toEqual([true, true]);
    release();
    expect([getController(dialog, 'dialog'), getController(inner, 'tabs'), getController(accordion, 'accordion')]).toEqual([undefined, undefined, undefined]);
  });

  it('[ENHANCE-08] keeps the controller of an element that only moves, inside a part that moves as well', async () => {
    mount(`<main></main><aside><section>${tabs('a')}</section></aside>`);
    started(document, { observe: true });
    const element = get('[data-hw="tabs"]'), controller = getController(element, 'tabs')!;
    get('[data-hw-value="fees"]').click(); expect(controller.value).toBe('fees');
    get('main').append(get('section')); await settled();
    expect(getController(element, 'tabs')).toBe(controller);
    const parked = get('section'); parked.remove(); get('aside').append(element); await settled();
    expect(getController(element, 'tabs')).toBe(controller);
    expect(controller.value).toBe('fees');
    get('[data-hw-value="data"]').click(); expect(controller.value).toBe('data');
  });

  it('[ENHANCE-09] hands an element over that moves from one observed root to another', async () => {
    mount(`<main>${tabs('a')}</main><aside></aside>`);
    const first = started(get('main'), { observe: true }), second = started(get('aside'), { observe: true });
    const element = get('[data-hw="tabs"]'), controller = getController(element, 'tabs')!;
    get('aside').append(element); await settled();
    first(); expect(getController(element, 'tabs')).toBe(controller);
    second(); expect(getController(element, 'tabs')).toBeUndefined();
  });

  it('[ENHANCE-10] shares one controller between overlapping roots, for content that is there and for content that is added', async () => {
    mount(`<main>${tabs('a')}</main>`);
    const main = get('main'), before = written(main);
    const page = started(document, { observe: true }), part = started(main, { observe: true }), once = started(main);
    main.insertAdjacentHTML('beforeend', tabs('b')); const [there, added] = main.querySelectorAll<HTMLElement>('[data-hw="tabs"]');
    await settled();
    const controller = getController(added!, 'tabs'); expect(controller).toBeDefined();
    page();
    expect([!!getController(there!, 'tabs'), getController(added!, 'tabs')]).toEqual([true, controller]);
    part();
    expect([!!getController(there!, 'tabs'), getController(added!, 'tabs')]).toEqual([true, undefined]);
    added!.remove(); once();
    expect(written(main)).toEqual(before);
  });

  it('[ENHANCE-11] looks only inside its root, only when it is asked to, and no longer after its release', async () => {
    mount('<main></main><aside></aside>');
    const onError = vi.fn(), mistake = document.createElement('div'); mistake.dataset.hw = 'tabs';
    started(document); const release = started(get('main'), { observe: true, onError });
    get('aside').innerHTML = tabs('a'); await settled();
    expect(getController(get('aside [data-hw]'), 'tabs')).toBeUndefined();
    get('main').innerHTML = tabs('b'); await settled();
    const element = get('main [data-hw]'); expect(getController(element, 'tabs')).toBeDefined();
    // What has left again before the observer runs is not tried.
    get('main').append(mistake); mistake.remove(); await settled();
    element.remove(); release(); await settled();
    get('main').innerHTML = tabs('c'); get('main').append(mistake); await settled();
    expect([getController(element, 'tabs'), getController(get('main [data-hw]'), 'tabs')]).toEqual([undefined, undefined]);
    expect(onError).not.toHaveBeenCalled();
  });

  it('[ENHANCE-12] starts the rest of the added content when the callback throws, and the error reaches the page', async () => {
    mount('<main></main>');
    const seen: unknown[] = [], mistake = new Error('The callback fails.');
    const listen = (event: ErrorEvent) => { event.preventDefault(); seen.push(event.error); };
    window.addEventListener('error', listen); vi.spyOn(console, 'error').mockImplementation(() => {});
    started(document, { observe: true, onError: () => { throw mistake; } });
    get('main').innerHTML = `<div data-hw="tabs"></div>${tabs('a')}`; await settled();
    window.removeEventListener('error', listen);
    expect(seen).toEqual([mistake]);
    expect(getController(get('[data-hw="tabs"]:last-child'), 'tabs')).toBeDefined();
  });

  it('[ENHANCE-13] waits with an element that the parser may not have finished', async () => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    // The parser has read the first list of tabs. Of the second it has only read the first tags so far.
    mount(`<main>${tabs('a')}<p>Text</p><div class="hw-tabs" data-hw="tabs" id="open"><div role="tablist"></div></div></main>`);
    const onError = vi.fn(); started(document, { observe: true, onError });
    expect([...document.querySelectorAll('[data-hw]')].map(element => !!getController(element, 'tabs'))).toEqual([true, false]);
    get('#open').outerHTML = tabs('b'); get('main').insertAdjacentHTML('beforeend', hookMarkup.accordion!('fees'));
    state.mockReturnValue('interactive'); document.dispatchEvent(new Event('DOMContentLoaded'));
    expect(onError.mock.calls).toEqual([]);
    expect([...document.querySelectorAll('[data-hw="tabs"]')].map(element => !!getController(element, 'tabs'))).toEqual([true, true]);
    expect(getController(get('[data-hw="accordion"]'), 'accordion')).toBeDefined();
    get('main').insertAdjacentHTML('beforeend', tabs('c')); await settled();
    expect(getController(get('main').lastElementChild!, 'tabs')).toBeDefined();
  });
});

describe('getController', () => {
  it('[GET-CONTROLLER-01] returns the controller that enhance started, by the name of the hook', () => {
    mount(tabs('a')); const element = get('[data-hw]');
    expect(getController(element, 'tabs')).toBeUndefined();
    const own = createTabs(element); expect(getController(element, 'tabs')).toBeUndefined(); own.destroy();
    const release = started(element); const controller = getController(element, 'tabs')!;
    controller.select('fees');
    expect(get('#a-tab-2').getAttribute('aria-selected')).toBe('true');
    expect(getController(element, 'accordion')).toBeUndefined();
    release(); expect(getController(element, 'tabs')).toBeUndefined();
  });
});
