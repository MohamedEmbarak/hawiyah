import { afterEach, describe, expect, it, vi } from 'vitest';
import { prepareAdditionFocus } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const row = (id: string) => `<li><a href="#${id}" id="${id}">${id}</a></li>`;
/** A list with two results and, below them, a link that was there before; then the button. */
function view({ below = '', items = [row('a'), row('b')].join('') } = {}) {
  document.body.innerHTML = `<a href="#x" id="elsewhere">x</a><section id="view"><h2 tabindex="-1" id="title">Results</h2><div id="content"><ul>${items}</ul>${below}</div><div class="more"><button type="button" id="more">Load more</button></div></section>`;
  const by = (id: string) => document.getElementById(id)!, button = by('more'), content = by('content');
  return {
    by, button, content, list: content.querySelector('ul')!,
    press(scroll = true) { button.focus(); return prepareAdditionFocus(by('view'), button, { content, scroll, item: ':scope > .more', control: 'button', fallback: by('title') }); },
    add(...ids: string[]) { content.querySelector('ul')!.insertAdjacentHTML('beforeend', ids.map(row).join('')); },
    busy(value: boolean) { if (value) button.setAttribute('aria-busy', 'true'); else button.removeAttribute('aria-busy'); },
  };
}
const settled = () => new Promise(resolve => { setTimeout(resolve); });
const focused = () => document.activeElement!.id;

describe('prepareAdditionFocus', () => {
  it('[ADDITION-FOCUS-01] goes to the first new control when the loading has ended, whatever comes first', async () => {
    const page = view(); page.press(); page.busy(true); await settled(); expect(focused()).toBe('more');
    page.add('c', 'd'); await settled(); expect(focused(), 'still loading').toBe('more');
    page.busy(false); await settled(); expect(focused()).toBe('c');
    page.press(); page.busy(true); await settled(); page.busy(false); page.add('e'); await settled(); expect(focused(), 'the results after the end of the loading').toBe('e');
    page.press(); page.add('f'); await settled(); expect(focused(), 'without a loading state').toBe('f');
  });
  it('[ADDITION-FOCUS-02] passes over what stood below the list, what is no stop, and what an old result received', async () => {
    const page = view({ below: '<p id="wrap"><a href="#y" id="foot">All results</a></p>' }); page.press();
    page.by('wrap').tabIndex = 0; page.by('a').parentElement!.insertAdjacentHTML('beforeend', '<button id="extra">x</button>');
    page.list.insertAdjacentHTML('beforeend', '<li>c <a>x</a><button disabled>x</button><span tabindex="-1">x</span></li>'); page.add('d', 'e'); await settled();
    expect(focused()).toBe('d');
  });
  it('[ADDITION-FOCUS-03] a list that is drawn anew has its old results first', async () => {
    const page = view(); page.press(); page.list.innerHTML = ['a', 'b', 'c'].map(row).join(''); await settled(); expect(focused()).toBe('c');
    const empty = view({ items: '<li>a</li>' }); empty.press(); empty.list.innerHTML = '<li>a</li>' + row('b'); await settled(); expect(focused()).toBe('b');
  });
  it('[ADDITION-FOCUS-04] a batch without a control leaves the focus on the button, and a later one still moves it', async () => {
    const page = view(); page.press(); page.busy(true); await settled(); page.list.insertAdjacentHTML('beforeend', '<li>c</li>'); page.busy(false); await settled(); expect(focused()).toBe('more');
    page.add('d'); await settled(); expect(focused()).toBe('d');
  });
  it.each([['removed', (page: ReturnType<typeof view>) => page.button.parentElement!.remove()], ['hidden', (page: ReturnType<typeof view>) => { page.button.parentElement!.hidden = true; }]])('[ADDITION-FOCUS-05] a button that is %s with the last batch gives the focus to the first new control, else to the heading', async (_, leave) => {
    const page = view(); page.press(); page.busy(true); await settled(); leave(page); page.add('c'); await settled(); expect(focused()).toBe('c');
    const bare = view(); bare.press(); bare.busy(true); await settled(); leave(bare); bare.list.insertAdjacentHTML('beforeend', '<li>c</li>'); await settled(); expect(focused()).toBe('title');
  });
  it('[ADDITION-FOCUS-06] leaves a reader alone who has gone on, and a view that has ended', async () => {
    const page = view(); page.press(); page.busy(true); await settled(); page.by('elsewhere').focus(); page.busy(false); page.add('c'); await settled(); expect(focused()).toBe('elsewhere');
    page.button.focus(); page.add('d'); await settled(); expect(focused(), 'the press is over').toBe('more');
    page.press()(); page.add('e'); await settled(); expect(focused(), 'ended by the component').toBe('more');
    page.press(); page.button.blur(); page.add('f'); await settled(); expect(document.activeElement, 'a click beside the button').toBe(document.body);
  });
  it('[ADDITION-FOCUS-07] a second press takes the place of the first', async () => {
    const page = view(); page.press(); page.list.insertAdjacentHTML('beforeend', '<li>c</li>'); await settled();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus'); page.press(); focus.mockClear(); page.add('d'); await settled(); expect(focused()).toBe('d'); expect(focus).toHaveBeenCalledOnce();
  });
  it('[ADDITION-FOCUS-08] a button that Safari did not focus takes the focus at the press, and the page scrolls only after a key', async () => {
    const page = view(); page.button.blur(); const options = { content: page.content, item: ':scope > .more', control: 'button', fallback: page.by('title') };
    prepareAdditionFocus(page.by('view'), page.button, { ...options, scroll: false }); expect(focused()).toBe('more');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus'); page.add('c'); await settled(); expect(focus.mock.lastCall).toEqual([{ preventScroll: true }]);
    page.press(true); page.add('d'); await settled(); expect(focus.mock.lastCall).toEqual([{ preventScroll: false }]); expect(focused()).toBe('d');
  });
});
