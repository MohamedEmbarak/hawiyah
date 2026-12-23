import { readFileSync } from 'node:fs';
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { contentMarkup, giveListing, moreMarkup, requestBody, requestBodyMarkup } from '../../core/test/fixtures/content-markup.js';
import { countListeners, FakeResizeObserver, report, stubObservers, watched } from '../../core/test/fixtures/layout.js';
import { createCodeSnippet, enhance } from '../src/index.js';
import type { CodeSnippetController, CodeSnippetOptions } from '../src/index.js';

const { label, copyLabel, copiedMessage, failedMessage, code } = requestBody, texts = { label, copyLabel, copiedMessage, failedMessage };
const folding = { ...texts, visibleLines: 2, expandLabel: 'Show all', collapseLabel: 'Show less' };
let warn: ReturnType<typeof vi.spyOn>; const controllers: CodeSnippetController[] = [];
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controllers.splice(0).forEach(controller => controller.destroy()); document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const place = (html: string) => { document.body.insertAdjacentHTML('beforeend', html); return document.body.lastElementChild as HTMLElement; };
function create(html: string = requestBodyMarkup.untitled, options: CodeSnippetOptions = texts) { const root = place(html), controller = createCodeSnippet(root, options); controllers.push(controller); return { root, controller, listing: root.querySelector('pre')!, more: () => root.querySelector<HTMLButtonElement>('.hw-code-block-more button') }; }
const attributes = (listing: Element) => ['role', 'aria-label', 'tabindex', 'data-overflow'].map(name => listing.getAttribute(name));
const warnings = () => (warn.mock.calls as unknown[][]).map(([message]) => String(message));
const clipboard = () => { const writeText = vi.fn(() => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } }); return writeText; };

it('[CODE-01] the controller takes the markup of the other adapters and leaves it as it is', () => {
  for (const markup of [requestBodyMarkup.titled, requestBodyMarkup.untitled, requestBodyMarkup.numbered]) expect(contentMarkup(create(markup).root)).toBe(markup);
  expect(warn).not.toHaveBeenCalled();
});

it('[CODE-01] the example of the README has every text and the markup of the other adapters', () => {
  const example = /## CodeSnippet\r?\n[\s\S]*?```html\r?\n([\s\S]*?)```/.exec(readFileSync('packages/vanilla/README.md', 'utf8'))![1]!, page = place(`<div>${example.replaceAll('\r', '')}</div>`), end = enhance(page), root = page.firstElementChild!;
  // White space between the elements of a block is not painted, and the attributes with the texts belong to the hook.
  for (const { name } of [...root.attributes]) if (name.startsWith('data-hw-')) root.removeAttribute(name);
  expect(contentMarkup(root).replace(/>\s+</g, '><')).toBe(requestBodyMarkup.titled.replaceAll(' id="body-code"', '').replace(' id="body"', '')); expect(warn).not.toHaveBeenCalled(); end();
});

it('[CODE-02] the button copies the whole listing, also when its lines are numbered and folded away', async () => {
  const writeText = clipboard(), { root, listing } = create(requestBodyMarkup.numbered, folding); expect(root.dataset.expanded).toBe('false');
  root.querySelector<HTMLButtonElement>('.hw-copy button')!.click(); expect(writeText.mock.calls).toEqual([[code]]); expect(listing.textContent).toBe(code);
  await vi.waitFor(() => expect(root.querySelector('[role="status"]')!.textContent).toBe('Copied'));
});

it('[CODE-04] a longer block is folded to the lines asked for, with a button that shows the others', () => {
  const reveal = vi.fn(); Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: reveal });
  const { root, listing, more } = create(undefined, folding); expect([root.dataset.expanded, listing.style.getPropertyValue('--hw-code-snippet-lines'), listing.textContent]).toEqual(['false', '2', code]);
  expect(contentMarkup(root.lastElementChild!)).toBe(moreMarkup('Show all', false));
  more()!.click(); expect(root.dataset.expanded).toBe('true'); expect(contentMarkup(root.lastElementChild!)).toBe(moreMarkup('Show less', true)); expect(reveal).not.toHaveBeenCalled();
  // The block can be far above the page when it folds again.
  more()!.click(); expect(root.dataset.expanded).toBe('false'); expect(reveal.mock.contexts).toEqual([root]); delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  const short = create(undefined, { ...folding, visibleLines: 3 }); expect(short.more()).toBeNull(); expect(short.root.hasAttribute('data-expanded')).toBe(false);
});

it('[CODE-05] each change of the expanded state is reported once, and the authored state is the start', () => {
  const changed = vi.fn(), heard = vi.fn(), { root, controller, more } = create(requestBodyMarkup.untitled.replace('<div ', '<div data-expanded="true" '), { ...folding, onExpandedChange: changed });
  root.addEventListener('hw:change', event => heard((event as CustomEvent).detail)); expect(controller.expanded).toBe(true); expect(more()!.textContent).toBe('Show less');
  controller.setExpanded(true); controller.setExpanded(false); more()!.click(); expect(changed.mock.calls).toEqual([[false], [true]]); expect(heard.mock.calls).toEqual([[{ expanded: false }], [{ expanded: true }]]); expect(controller.expanded).toBe(true);
});

it('[CODE-06] the listing is a stop for Tab with a role and a name only while it scrolls, and as long as it has the focus', () => {
  vi.useFakeTimers(); stubObservers(); const size = giveListing(800), { listing } = create(), measure = () => { report(FakeResizeObserver, [listing]); vi.advanceTimersByTime(20); };
  expect(attributes(listing)).toEqual(['group', 'Request body', '0', 'end']);
  size.code = 200; measure(); expect(attributes(listing)).toEqual([null, null, null, 'none']);
  size.code = 800; measure(); listing.focus(); size.code = 200; measure(); expect(attributes(listing)).toEqual(['group', 'Request body', '0', 'none']);
  listing.blur(); expect(attributes(listing)).toEqual([null, null, null, 'none']);
});

it('[CODE-08] wrapped code has no stop for Tab; one line leaves out what belongs to a block and says so', () => {
  stubObservers(); giveListing(800); const wrapped = create(requestBodyMarkup.wrapped); expect(contentMarkup(wrapped.root)).toBe(requestBodyMarkup.wrapped); expect(warn).not.toHaveBeenCalled();
  expect(attributes(create(requestBodyMarkup.singleLine).listing)).toEqual(['group', 'Request body', '0', 'end']); expect(warn).not.toHaveBeenCalled();
  const { more } = create(requestBodyMarkup.singleLine.replace('<div ', '<div data-wrap="true" ').replace('npm run build', 'one\ntwo\nthree'), folding); expect(more()).toBeNull();
  expect(warnings().map(message => /ignores "\w+"|line break/.exec(message)![0])).toEqual(['ignores "wrap"', 'ignores "visibleLines"', 'line break']);
});

it('[CODE-09] a missing text is reported, and without both labels nothing is folded away', () => {
  const bare = requestBodyMarkup.untitled.replaceAll(/ aria-label="[^"]*"/g, ''), { root, listing } = create(bare, { visibleLines: 2, expandLabel: 'Show all' });
  expect(root.hasAttribute('data-expanded')).toBe(false); expect(listing.hasAttribute('aria-label')).toBe(false);
  expect(warnings().map(message => /requires "(\w+)"/.exec(message)![1]).sort()).toEqual(['collapseLabel', 'copiedMessage', 'failedMessage', 'label', 'label']);
  resetTextWarnings(); warn.mockClear();
  const page = place(`<div>${bare.replace('<div ', '<div data-hw="code-snippet" data-hw-label="Request body" data-hw-copy-label="Copy" data-hw-copied-message="Copied" data-hw-failed-message="Not copied" data-hw-visible-lines="2" data-hw-expand-label="Show all" data-hw-collapse-label="Show less" ')}</div>`), end = enhance(page);
  expect([page.querySelector('pre')!.getAttribute('aria-label'), page.querySelector('.hw-copy button')!.getAttribute('aria-label'), page.querySelector('.hw-code-block-more')!.textContent]).toEqual(['Request body', 'Copy', 'Show all']); expect(warn).not.toHaveBeenCalled(); end();
});

it('[CODE-11] new code in the listing is folded by its own lines, and a copy button with a hook of its own keeps it', async () => {
  const writeText = clipboard(), { root, listing, more } = create(undefined, folding); listing.firstElementChild!.textContent = 'one line'; await vi.waitFor(() => expect(more()).toBeNull()); expect(root.hasAttribute('data-expanded')).toBe(false);
  root.querySelector<HTMLButtonElement>('.hw-copy button')!.click(); expect(writeText.mock.calls).toEqual([['one line']]);
  listing.firstElementChild!.textContent = '1\n2\n3\n4'; await vi.waitFor(() => expect(more()!.textContent).toBe('Show all'));
  const page = place(`<div>${requestBodyMarkup.untitled.replace('<div ', '<div data-hw="code-snippet" ').replace('<span class="hw-copy"', '<span data-hw="copy-button" data-hw-text="own text" data-hw-copied-message="Copied" data-hw-failed-message="Not copied" class="hw-copy"')}</div>`), end = enhance(page);
  page.querySelector<HTMLButtonElement>('.hw-copy button')!.click(); expect(writeText.mock.calls.slice(1)).toEqual([['own text']]); end();
});

it('[CODE-12] destroy gives back the authored markup and leaves no listener and no observer', () => {
  stubObservers(); giveListing(800); const left = countListeners(), authored = requestBodyMarkup.untitled, { root, controller, more } = create(authored, folding);
  more()!.click(); expect(watched()).toBeGreaterThan(0); controller.destroy(); controller.setExpanded(false); expect(contentMarkup(root)).toBe(authored); expect(root.querySelector('pre')!.hasAttribute('style')).toBe(false); expect(watched()).toBe(0); expect(left()).toEqual([]);
});
