import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { provideHawiyah } from '@hawiyah/angular';
import { contentMarkup, giveListing, moreMarkup, requestBody, requestBodyMarkup } from '../../core/test/fixtures/content-markup';
import { FakeResizeObserver, report, stubObservers } from '../../core/test/fixtures/layout';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
let root: HTMLElement; const { code } = requestBody;
const texts = 'id="body" label="Request body" copyLabel="Copy the request body" copiedMessage="Copied" failedMessage="Not copied"';
const folding = `${texts} [visibleLines]="visible" expandLabel="Show all" collapseLabel="Show less"`;
function mount(attributes: string, state: Record<string, unknown> = {}, more = '') { const view = page(`<hw-code-snippet ${attributes} [code]="code" ${more} />`, { code, visible: 2, ...state }); root = view.root; return view; }
const snippet = () => root.querySelector<HTMLElement>('.hw-code-snippet')!, listing = () => root.querySelector('pre')!, more = () => root.querySelector<HTMLButtonElement>('.hw-code-block-more button');
/** The id stands on the element of Angular, which is around the snippet. */
const markup = (element: Element = snippet()) => contentMarkup(element);
const without = (expected: string) => expected.replace(' id="body"', '');
const attributes = () => ['role', 'aria-label', 'tabindex', 'data-overflow'].map(name => listing().getAttribute(name));
const clipboard = () => { const writeText = vi.fn(() => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } }); return writeText; };

it('[CODE-01] the title and the copy button stand above the listing; without a title the button follows it', () => {
  const view = mount(`${texts} [title]="title"`, { title: requestBody.title }); expect(markup()).toBe(without(requestBodyMarkup.titled)); expect(root.querySelector('hw-code-snippet')!.id).toBe('body');
  view.update({ title: '' }); expect(markup()).toBe(without(requestBodyMarkup.untitled));
  mount(`${texts} title="request.json"`); expect(root.querySelector('hw-code-snippet')!.hasAttribute('title')).toBe(false); expect(root.querySelector('.hw-code-block-title')!.textContent).toBe('request.json');
});

it('[CODE-02] the button copies the code as it was given, also when its lines are numbered and folded away', async () => {
  const writeText = clipboard(), given = 'one\r\ntwo\r\nthree\r\n';
  mount(`${folding} lineNumbers`, { code: given }); expect(snippet().dataset.expanded).toBe('false');
  root.querySelector<HTMLButtonElement>('.hw-copy button')!.click(); expect(writeText.mock.calls).toEqual([[given]]);
  await vi.waitFor(() => expect(root.querySelector('[role="status"]')!.textContent).toBe('Copied'));
});

it('[CODE-03] with lineNumbers every line is an element with its line break, and the text stays the code', () => {
  const view = mount(`${texts} lineNumbers`); expect(markup()).toBe(without(requestBodyMarkup.numbered)); expect(listing().textContent).toBe(code);
  view.update({ code: 'one\r\n\r\ntwo' }); expect([...root.querySelectorAll('.hw-code-line')].map(line => line.textContent)).toEqual(['one\n', '\n', 'two']);
});

it('[CODE-04] a longer block is folded to the lines asked for, with a button that shows the others', () => {
  const reveal = vi.fn(); Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: reveal });
  const changed = vi.fn(), view = mount(folding, { changed }, '(expandedChange)="changed($event)"');
  expect([snippet().dataset.expanded, listing().style.getPropertyValue('--hw-code-snippet-lines'), listing().textContent]).toEqual(['false', '2', code]);
  expect(markup(snippet().lastElementChild!)).toBe(moreMarkup('Show all', false)); expect(changed).not.toHaveBeenCalled();
  more()!.click(); expect(snippet().dataset.expanded).toBe('true'); expect(markup(snippet().lastElementChild!)).toBe(moreMarkup('Show less', true)); expect(reveal).not.toHaveBeenCalled();
  // The block can be far above the page when it folds again.
  more()!.click(); expect(changed.mock.calls).toEqual([[true], [false]]); expect(reveal.mock.contexts).toEqual([snippet()]); delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  view.update({ visible: 3 }); expect(more()).toBeNull(); expect(snippet().hasAttribute('data-expanded')).toBe(false); expect(listing().style.getPropertyValue('--hw-code-snippet-lines')).toBe('');
});

it('[CODE-05] the application binds the expanded state both ways', () => {
  const view = mount(folding, { open: false }, '[(expanded)]="open"'); more()!.click(); expect((view.state as { open?: boolean }).open).toBe(true); expect(snippet().dataset.expanded).toBe('true'); view.fixture.detectChanges();
  view.update({ open: false } as never); expect(snippet().dataset.expanded).toBe('false'); mount(`${folding} expanded`); expect(snippet().dataset.expanded).toBe('true');
});

it('[CODE-06] the listing is a stop for Tab with a role and a name only while it scrolls, and as long as it has the focus', () => {
  vi.useFakeTimers(); stubObservers(); const size = giveListing(800), measure = () => { report(FakeResizeObserver, [listing()]); vi.advanceTimersByTime(20); };
  mount(texts); expect(attributes()).toEqual(['group', 'Request body', '0', 'end']);
  size.code = 200; measure(); expect(attributes()).toEqual([null, null, null, 'none']);
  size.code = 800; measure(); listing().focus(); size.code = 200; measure(); expect(attributes()).toEqual(['group', 'Request body', '0', 'none']);
  listing().blur(); expect(attributes()).toEqual([null, null, null, 'none']);
});

it('[CODE-07] the application colours the code, and the button still copies the text', () => {
  const writeText = clipboard();
  ({ root } = page(`<ng-template #coloured let-code><b class="hw-code-token-string">{{ code.length }}</b></ng-template><hw-code-snippet ${texts} [code]="code" lineNumbers [codeTemplate]="coloured" />`, { code: 'a\r\nb' }));
  expect(contentMarkup(listing().firstElementChild!)).toBe('<code><b class="hw-code-token-string">3</b></code>');
  root.querySelector<HTMLButtonElement>('.hw-copy button')!.click(); expect(writeText.mock.calls).toEqual([['a\r\nb']]);
});

it('[CODE-08] wrapped code has no stop for Tab; one line leaves out what belongs to a block and says so', () => {
  vi.useFakeTimers(); stubObservers(); giveListing(800); const warnings = missingTextWarnings();
  const view = mount(`${texts} [wrap]="wrap"`, { wrap: true }); expect(markup()).toBe(without(requestBodyMarkup.wrapped));
  view.update({ wrap: false } as never); expect(attributes()).toEqual(['group', 'Request body', '0', 'end']);
  mount(`${texts} variant="single-line"`, { code: 'npm run build' }); listing().removeAttribute('data-overflow'); listing().removeAttribute('style'); expect(markup()).toBe(without(requestBodyMarkup.singleLine)); expect(warnings).toEqual([]);
  mount(`${folding} title="request.json" variant="single-line" wrap lineNumbers`, { code: 'one\ntwo\nthree' });
  expect([snippet().childElementCount, more(), contentMarkup(listing().firstElementChild!), snippet().hasAttribute('data-wrap')]).toEqual([2, null, '<code>one\ntwo\nthree</code>', false]);
  expect(warnings.map(message => /ignores "\w+"|line break/.exec(message)![0])).toEqual(['ignores "title"', 'ignores "wrap"', 'ignores "lineNumbers"', 'ignores "visibleLines"', 'line break']);
});

it('[CODE-09] a missing text is reported once: without a name there is no copy button, and without both labels nothing is folded away', () => {
  const warnings = missingTextWarnings(); mount('label="" [visibleLines]="2" expandLabel="Show all"');
  expect(snippet().childElementCount).toBe(1); expect(snippet().hasAttribute('data-expanded')).toBe(false); expect(listing().hasAttribute('aria-label')).toBe(false);
  expect(warnings.map(message => /requires "(\w+)"/.exec(message)![1]).sort()).toEqual(['collapseLabel', 'copiedMessage', 'copyLabel', 'failedMessage', 'label']);
  warnings.length = 0; TestBed.resetTestingModule(); TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: { copiedMessage: 'Done', failedMessage: 'Failed' } })] });
  mount('label="Command" copyLabel="Copy"'); expect(root.querySelector('.hw-copy button')!.getAttribute('aria-label')).toBe('Copy'); expect(warnings).toEqual([]);
});
