// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCarousel, createCookieConsent, createDataTable, createFeedback, createToggleGroup, createTreeView } from '../src/content.js';

afterEach(() => { document.body.innerHTML = ''; localStorage.clear(); vi.restoreAllMocks(); vi.useRealTimers(); });
function mount(html: string): HTMLElement { document.body.innerHTML = html; return document.body.firstElementChild as HTMLElement; }
function key(element: HTMLElement, value: string, extra: KeyboardEventInit = {}): KeyboardEvent { const event = new KeyboardEvent('keydown', {key: value, bubbles: true, cancelable: true, ...extra}); element.dispatchEvent(event); return event; }

describe('toggle groups and feedback', () => {
  it('uses native radio changes, skips disabled choices, resets and restores checked state', async () => {
    const form = mount(`<form><fieldset data-hw="toggle-group"><legend>View</legend><label><input type="radio" name="view" value="list" checked>List</label><label><input type="radio" name="view" value="grid">Grid</label><label><input type="radio" name="view" value="blocked" disabled>Unavailable</label></fieldset></form>`) as HTMLFormElement;
    const root = form.firstElementChild as HTMLElement; const before = root.outerHTML; const changed = vi.fn(); const callback = vi.fn(); form.addEventListener('hw:change', changed);
    const controller = createToggleGroup(root, {onValueChange: callback});
    const radios = [...root.querySelectorAll<HTMLInputElement>('input')]; radios[1]!.click();
    expect(controller.value).toBe('grid'); expect(new FormData(form).get('view')).toBe('grid'); expect(changed).toHaveBeenCalledTimes(1); expect(callback).toHaveBeenCalledWith('grid');
    controller.select('blocked'); expect(controller.value).toBe('grid');
    form.reset(); await Promise.resolve(); expect(controller.value).toBe('list'); expect(radios[0]!.checked).toBe(true);
    controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before);
    controller.select('grid'); expect(radios[0]!.checked).toBe(true);
  });

  it('supports multiple pressed values and repeated form entries without submitting buttons', async () => {
    const form = mount(`<form><div data-hw="toggle-group" data-hw-multiple="true" data-hw-name="format" role="group" aria-label="Format"><button data-hw-value="bold" aria-pressed="true">Bold</button><button data-hw-value="italic" aria-pressed="false">Italic</button></div></form>`) as HTMLFormElement;
    const root = form.firstElementChild as HTMLElement; const before = root.outerHTML; const submitted = vi.fn(event => event.preventDefault()); form.addEventListener('submit', submitted);
    const controller = createToggleGroup(root); root.querySelectorAll<HTMLButtonElement>('button')[1]!.click();
    expect(controller.value).toEqual(['bold', 'italic']); expect(new FormData(form).getAll('format')).toEqual(['bold', 'italic']); expect(submitted).not.toHaveBeenCalled();
    root.dataset.hwReadonly = 'true'; controller.select('bold'); expect(controller.value).toEqual(['bold', 'italic']); root.removeAttribute('data-hw-readonly');
    form.reset(); await Promise.resolve(); expect(controller.value).toEqual(['bold']);
    controller.destroy(); expect(root.outerHTML).toBe(before);
  });

  it('announces feedback once, submits its hidden value, and restores authored status on cleanup', async () => {
    const form = mount(`<form><div data-hw="feedback" data-hw-success-message="Thank you for your feedback."><button data-hw-value="yes" aria-pressed="false">Yes</button><button data-hw-value="no" aria-pressed="false">No</button><input type="hidden" name="helpful" data-hw-feedback-value><span data-hw-feedback-status role="status">Choose an answer</span></div></form>`) as HTMLFormElement;
    const root = form.firstElementChild as HTMLElement; const before = root.outerHTML; const changed = vi.fn(); root.addEventListener('hw:change', changed); const controller = createFeedback(root);
    root.querySelector<HTMLButtonElement>('button')!.click(); expect(controller.value).toEqual({ helpful: true, comment: '' }); expect(new FormData(form).get('helpful')).toBe('yes'); expect(root.querySelector('[data-hw-feedback-status]')!.textContent).toContain('Thank you');
    controller.select(true); expect(changed).toHaveBeenCalledTimes(2);
    root.setAttribute('aria-disabled', 'true'); controller.select(false); expect(controller.value.helpful).toBe(true); await Promise.resolve(); expect(new FormData(form).has('helpful')).toBe(false); root.removeAttribute('aria-disabled'); await Promise.resolve();
    form.reset(); await Promise.resolve(); expect(controller.value).toEqual({ helpful: null, comment: '' });
    controller.select(false); controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before);
  });
  it('[FEEDBACK-05] a form reset restores the authored choice, comment, hidden input and empty status; without a submit button the choice reports feedback', async () => {
    const form = mount(`<form><div class="hw-feedback" data-hw="feedback" role="group" aria-label="Helpful?" data-hw-success-message="Thanks."><div class="hw-feedback-actions"><button type="button" class="hw-button" data-variant="secondary" data-hw-value="yes" aria-pressed="true">Yes</button><button type="button" class="hw-button" data-variant="secondary" data-hw-value="no" aria-pressed="false">No</button></div><div class="hw-feedback-comment" data-hw-feedback-comment hidden><label for="c">Comment</label><textarea id="c">Clear</textarea><button type="button" class="hw-button" data-hw-feedback-submit>Send</button></div><p role="status" data-hw-feedback-status></p><input type="hidden" name="helpful" value="yes" data-hw-feedback-value></div></form>`) as HTMLFormElement;
    const root = form.firstElementChild as HTMLElement; const changed = vi.fn(); const controller = createFeedback(root, { onValueChange: changed });
    expect(controller.value).toEqual({ helpful: true, comment: 'Clear' }); const textarea = root.querySelector('textarea')!;
    controller.select(false); textarea.value = 'Late'; textarea.dispatchEvent(new Event('input', { bubbles: true })); controller.submit();
    expect(root.querySelector('[data-hw-feedback-status]')!.textContent).toBe('Thanks.'); changed.mockClear();
    form.reset(); await Promise.resolve();
    expect(controller.value).toEqual({ helpful: true, comment: 'Clear' }); expect(textarea.value).toBe('Clear'); expect(new FormData(form).get('helpful')).toBe('yes');
    expect(root.querySelector('[data-hw-feedback-status]')!.textContent).toBe(''); expect(root.querySelector('[data-hw-value="yes"]')!.getAttribute('aria-pressed')).toBe('true'); expect(changed.mock.calls).toEqual([[{ helpful: true, comment: 'Clear' }]]);
    controller.destroy();
    const plain = mount('<div data-hw="feedback" role="group" aria-label="Helpful?" data-hw-success-message="Thanks."><button type="button" data-hw-value="yes" aria-pressed="false">Yes</button><button type="button" data-hw-value="no" aria-pressed="false">No</button><p role="status" data-hw-feedback-status></p></div>');
    const sent = vi.fn(); const quick = createFeedback(plain, { onFeedback: sent }); plain.querySelector<HTMLButtonElement>('[data-hw-value="no"]')!.click();
    expect(sent.mock.calls).toEqual([[{ helpful: false, comment: '' }]]); expect(plain.querySelector('[data-hw-feedback-status]')!.textContent).toBe('Thanks.'); quick.destroy();
  });
  it('[FEEDBACK-07] authored reasons: the fieldset of the chosen answer is shown, the value lists its checked boxes in order, a new answer empties it, and reset and cleanup restore the authored state', async () => {
    const reason = (value: string, label: string, checked = false) => `<label class="hw-choice"><input class="hw-checkbox" type="checkbox" name="reason" value="${value}"${checked ? ' checked' : ''}>${label}</label>`;
    const form = mount(`<form><div class="hw-feedback" data-hw="feedback" role="group" aria-label="Helpful?" data-hw-success-message="Thanks."><div class="hw-feedback-actions"><button type="button" data-hw-value="yes" aria-pressed="false">Yes</button><button type="button" data-hw-value="no" aria-pressed="true">No</button></div><input type="hidden" name="helpful" value="no" data-hw-feedback-value><div class="hw-feedback-comment" data-hw-feedback-comment><fieldset class="hw-field hw-feedback-reasons" data-hw-feedback-reasons="yes"><legend class="hw-label">Why?</legend>${reason('clear', 'Clear')}${reason('quick', 'Quick')}</fieldset><fieldset class="hw-field hw-feedback-reasons" data-hw-feedback-reasons="no"><legend class="hw-label">Why?</legend>${reason('unclear', 'Unclear')}${reason('missing', 'Missing', true)}${reason('old', 'Out of date')}</fieldset><textarea></textarea><button type="button" data-hw-feedback-submit>Send</button></div><p role="status" data-hw-feedback-status></p></div></form>`);
    const root = form.firstElementChild as HTMLElement; const before = root.outerHTML; const changed = vi.fn(); const controller = createFeedback(root, { onValueChange: changed });
    const [yesSet, noSet] = [...root.querySelectorAll<HTMLFieldSetElement>('fieldset')]; const boxes = (set: Element) => [...set.querySelectorAll<HTMLInputElement>('input')];
    expect(controller.value).toEqual({ helpful: false, comment: '', reasons: ['missing'] }); expect([yesSet!.hidden, noSet!.hidden]).toEqual([true, false]);
    boxes(noSet!)[2]!.click(); boxes(noSet!)[0]!.click();
    expect(changed.mock.calls.at(-1)).toEqual([{ helpful: false, comment: '', reasons: ['unclear', 'missing', 'old'] }]); expect(new FormData(form).getAll('reason')).toEqual(['unclear', 'missing', 'old']);
    controller.select(true);
    expect(changed.mock.calls.at(-1)).toEqual([{ helpful: true, comment: '', reasons: [] }]); expect([yesSet!.hidden, noSet!.hidden]).toEqual([false, true]); expect(boxes(noSet!).some(box => box.checked)).toBe(false);
    boxes(yesSet!)[1]!.click(); expect(controller.value.reasons).toEqual(['quick']);
    controller.setReasons(['clear', 'unknown', 'quick']); expect(controller.value.reasons).toEqual(['clear', 'quick']); expect(boxes(yesSet!).map(box => box.checked)).toEqual([true, true]);
    root.setAttribute('aria-disabled', 'true'); await Promise.resolve(); expect(yesSet!.disabled).toBe(true); root.removeAttribute('aria-disabled'); await Promise.resolve();
    changed.mockClear(); form.reset(); await Promise.resolve();
    expect(controller.value).toEqual({ helpful: false, comment: '', reasons: ['missing'] }); expect(boxes(noSet!).map(box => box.checked)).toEqual([false, true, false]); expect(changed).toHaveBeenCalledOnce();
    controller.select(true); boxes(yesSet!)[0]!.click(); controller.destroy(); expect(root.outerHTML).toBe(before); expect(boxes(noSet!).map(box => box.checked)).toEqual([false, true, false]);
  });
});

describe('cookie consent', () => {
  it('persists only with an explicit storage key and restores visibility on cleanup', () => {
    const root = mount(`<section data-hw="cookie-consent"><button data-hw-consent="accepted">Accept optional</button><button data-hw-consent="rejected">Reject optional</button></section>`);
    const before = root.outerHTML; const writes = vi.spyOn(Storage.prototype, 'setItem'); const changed = vi.fn(); root.addEventListener('hw:change', changed);
    const controller = createCookieConsent(root); root.querySelector<HTMLButtonElement>('button')!.click();
    expect(controller.open).toBe(false); expect(root.hidden).toBe(true); expect(writes).not.toHaveBeenCalled(); expect(changed).toHaveBeenCalledTimes(2);
    controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before);
    const persistent = createCookieConsent(root, {storageKey: 'hawiyah-test-consent'}); persistent.choose('rejected'); expect(localStorage.getItem('hawiyah-test-consent')).toBe('rejected'); persistent.destroy();
    const restored = createCookieConsent(root, {storageKey: 'hawiyah-test-consent'}); expect(restored.open).toBe(false); expect(root.hidden).toBe(true); restored.destroy(); expect(root.outerHTML).toBe(before);
  });

  it('still emits a choice when the browser denies persistence', () => {
    const root = mount(`<section><button data-hw-consent="accepted">Accept</button></section>`); const changed = vi.fn();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('Blocked'); }); vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Blocked'); });
    const controller = createCookieConsent(root, {storageKey: 'denied', onConsent: changed}); controller.choose('accepted'); expect(changed).toHaveBeenCalledWith('accepted'); expect(root.hidden).toBe(true); controller.destroy();
  });
});

const treeMarkup = `<ul data-hw="tree-view" role="tree" aria-label="Services" dir="rtl"><li role="treeitem" data-hw-value="business" aria-expanded="false"><button type="button" data-hw-tree-toggle tabindex="-1" aria-label="Toggle business">+</button><span data-hw-tree-label>Business</span></li><li role="treeitem" data-hw-value="blocked" aria-level="2" aria-disabled="true"><span data-hw-tree-label>Blocked</span></li><li role="treeitem" data-hw-value="license" aria-level="2"><span data-hw-tree-label>License</span></li><li role="treeitem" data-hw-value="personal"><span data-hw-tree-label>Personal</span></li></ul>`;
describe('tree navigation', () => {
  it('expands in RTL, skips disabled nodes, selects by keyboard, and restores the DOM', () => {
    const root = mount(treeMarkup); const before = root.outerHTML; const changed = vi.fn(); const controller = createTreeView(root, {onValueChange: changed});
    const business = root.querySelector<HTMLElement>('[data-hw-value="business"]')!; business.focus(); expect([...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].map(item => item.hidden)).toEqual([false, true, true, false]);
    key(business, 'ArrowLeft'); expect(business.getAttribute('aria-expanded')).toBe('true'); key(business, 'ArrowLeft');
    expect((document.activeElement as HTMLElement).dataset.hwValue).toBe('license'); key(document.activeElement as HTMLElement, ' '); expect(controller.value).toBe('license'); expect(changed).toHaveBeenCalledWith('license');
    key(document.activeElement as HTMLElement, 'ArrowRight'); expect(document.activeElement).toBe(business); key(business, 'ArrowRight'); expect(business.getAttribute('aria-expanded')).toBe('false');
    key(business, 'ArrowDown'); expect((document.activeElement as HTMLElement).dataset.hwValue).toBe('personal');
    controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before);
  });

  it('supports visible-node typeahead and leaves modified shortcuts alone', () => {
    vi.useFakeTimers(); const root = mount(treeMarkup); const controller = createTreeView(root); const business = root.querySelector<HTMLElement>('[data-hw-value="business"]')!;
    business.focus(); key(business, 'l'); expect(document.activeElement).toBe(business); vi.advanceTimersByTime(501);
    key(business, 'p'); expect((document.activeElement as HTMLElement).dataset.hwValue).toBe('personal');
    expect(key(document.activeElement as HTMLElement, 'Home', {ctrlKey: true}).defaultPrevented).toBe(false);
    controller.toggle('business'); vi.advanceTimersByTime(501); controller.focus('business'); key(business, 'l'); expect((document.activeElement as HTMLElement).dataset.hwValue).toBe('license');
    controller.toggle('business'); expect(document.activeElement).toBe(business);
    controller.destroy(); vi.runAllTimers(); expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
  });

  it('rejects nested tree items without modifying markup: a labelled item must not contain its child items', () => {
    const root = mount(`<ul><li role="treeitem" data-hw-value="one"><span data-hw-tree-label>One</span><ul role="group"><li role="treeitem" data-hw-value="two"><span data-hw-tree-label>Two</span></li></ul></li></ul>`); const before = root.outerHTML;
    expect(() => createTreeView(root)).toThrow('flat list'); expect(root.outerHTML).toBe(before);
  });

  it('rejects duplicate item values without partially modifying markup', () => {
    const root = mount(`<ul><li role="treeitem" data-hw-value="same">One</li><li role="treeitem" data-hw-value="same">Two</li></ul>`); const before = root.outerHTML;
    expect(() => createTreeView(root)).toThrow('unique'); expect(root.outerHTML).toBe(before);
  });
});

describe('carousel', () => {
  it('bounds navigation, announces position, and preserves slide content and authored state', () => {
    const root = mount(`<section data-hw="carousel" data-hw-slide-label="{position} of {total}" data-hw-empty-label="No slides" aria-label="Featured"><div><article data-hw-slide><a href="#one">First</a></article><article data-hw-slide hidden><a href="#two">Second</a></article></div><button data-hw-previous>Previous</button><span data-hw-carousel-status role="status">Ready</span><button data-hw-next>Next</button></section>`); const before = root.outerHTML; const changed = vi.fn(); const controller = createCarousel(root, {onValueChange: changed});
    const previous = root.querySelector<HTMLButtonElement>('[data-hw-previous]')!; const next = root.querySelector<HTMLButtonElement>('[data-hw-next]')!;
    expect(previous.disabled).toBe(false); expect(previous.getAttribute('aria-disabled')).toBe('true'); expect(root.querySelector('[data-hw-carousel-status]')!.textContent).toBe('1 of 2');
    next.click(); expect(controller.index).toBe(1); expect(next.getAttribute('aria-disabled')).toBe('true'); expect(root.querySelector<HTMLElement>('[data-hw-slide]')!.hidden).toBe(true); expect(changed).toHaveBeenCalledWith(1);
    controller.next(); expect(changed).toHaveBeenCalledTimes(1); controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before);
    const looping = createCarousel(root, {loop: true}); looping.previous(); expect(looping.index).toBe(1); looping.next(); expect(looping.index).toBe(0); looping.destroy();
  });
});

describe('data table sorting', () => {
  it('sorts native row nodes numerically and stably, exposes aria-sort, and restores original order', () => {
    const root = mount(`<table data-hw="data-table" data-hw-locale="en"><caption>Requests</caption><thead><tr><th data-hw-key="name"><button data-hw-sort="name">Name</button></th><th data-hw-key="count" data-hw-type="number"><button data-hw-sort="count">Count</button></th></tr></thead><tbody>\n<tr id="a"><td>Item 10</td><td>١٠</td></tr><!-- retain --><tr id="b"><td>Item 2</td><td data-hw-sort-value="2">two</td></tr><tr id="c"><td>Item 2</td><td>٢</td></tr>\n</tbody></table>`); const before = root.outerHTML; const callback = vi.fn(); const controller = createDataTable(root, {onSortKeyChange: callback}); const rowB = root.querySelector('#b');
    const ids = () => [...root.querySelectorAll('tbody tr')].map(row => row.id);
    controller.sort('count'); expect(ids()).toEqual(['b', 'c', 'a']); expect(root.querySelector('[data-hw-key="count"]')!.getAttribute('aria-sort')).toBe('ascending'); expect(root.querySelector('#b')).toBe(rowB);
    controller.sort('count'); expect(ids()).toEqual(['a', 'b', 'c']); expect(controller.sortDirection).toBe('descending');
    root.querySelector<HTMLButtonElement>('[data-hw-sort="name"]')!.click(); expect(ids()).toEqual(['b', 'c', 'a']); expect(root.querySelector('[data-hw-key="count"]')!.getAttribute('aria-sort')).toBe('none'); expect(callback).toHaveBeenLastCalledWith('name');
    controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before); controller.sort('count'); expect(ids()).toEqual(['a', 'b', 'c']);
  });
});
