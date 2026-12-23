import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { CodeSnippet, HawiyahProvider } from './src/index.js';
import { contentMarkup, giveListing, moreMarkup, requestBody, requestBodyMarkup } from '../core/test/fixtures/content-markup.js';
import { FakeResizeObserver, report, stubObservers } from '../core/test/fixtures/layout.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); delete (navigator as { clipboard?: unknown }).clipboard; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const render = (node: ReactNode) => act(async () => root.render(node));
const snippet = () => container.querySelector<HTMLElement>('.hw-code-snippet')!, listing = () => container.querySelector('pre')!, more = () => container.querySelector<HTMLButtonElement>('.hw-code-block-more button');
const warnings = () => (warn.mock.calls as unknown[][]).map(([message]) => String(message));
const { title: _, ...untitled } = requestBody, folding = { ...untitled, visibleLines: 2, expandLabel: 'Show all', collapseLabel: 'Show less' };
const attributes = () => ['role', 'aria-label', 'tabindex', 'data-overflow'].map(name => listing().getAttribute(name));

it('[CODE-01] the title and the copy button stand above the listing; without a title the button follows it', async () => {
  await render(<CodeSnippet {...requestBody} />); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.titled);
  await render(<CodeSnippet {...untitled} />); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.untitled); expect(warn).not.toHaveBeenCalled();
});

it('[CODE-02] the button copies the code as it was given, also when its lines are numbered and folded away', async () => {
  const writeText = vi.fn(() => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const code = 'one\r\ntwo\r\nthree\r\n';
  await render(<CodeSnippet {...folding} code={code} lineNumbers />); expect(snippet().dataset.expanded).toBe('false');
  await act(async () => container.querySelector<HTMLButtonElement>('.hw-copy button')!.click());
  expect(writeText.mock.calls).toEqual([[code]]); expect(container.querySelector('[role="status"]')!.textContent).toBe('Copied');
});

it('[CODE-03] with lineNumbers every line is an element with its line break, and the text stays the code', async () => {
  await render(<CodeSnippet {...untitled} lineNumbers />); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.numbered); expect(listing().textContent).toBe(requestBody.code);
  await render(<CodeSnippet {...untitled} code={'one\r\n\r\ntwo'} lineNumbers />); expect([...container.querySelectorAll('.hw-code-line')].map(line => line.textContent)).toEqual(['one\n', '\n', 'two']);
});

it('[CODE-04] a longer block is folded to the lines asked for, with a button that shows the others', async () => {
  const reveal = vi.fn(); Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: reveal });
  const changed = vi.fn(); await render(<CodeSnippet {...folding} onExpandedChange={changed} />);
  expect([snippet().dataset.expanded, listing().style.getPropertyValue('--hw-code-snippet-lines'), listing().textContent]).toEqual(['false', '2', requestBody.code]);
  expect(contentMarkup(snippet().lastElementChild!)).toBe(moreMarkup('Show all', false)); expect(changed).not.toHaveBeenCalled();
  await act(async () => more()!.click()); expect(snippet().dataset.expanded).toBe('true'); expect(contentMarkup(snippet().lastElementChild!)).toBe(moreMarkup('Show less', true)); expect(reveal).not.toHaveBeenCalled();
  // The block can be far above the page when it folds again.
  await act(async () => more()!.click()); expect(changed.mock.calls).toEqual([[true], [false]]); expect(reveal.mock.contexts).toEqual([snippet()]); delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  await render(<CodeSnippet {...folding} visibleLines={3} />); expect(more()).toBeNull(); expect(snippet().hasAttribute('data-expanded')).toBe(false); expect(listing().style.getPropertyValue('--hw-code-snippet-lines')).toBe('');
});

it('[CODE-05] the application holds the expanded state, or gives its start', async () => {
  const changed = vi.fn(); await render(<CodeSnippet {...folding} expanded={false} onExpandedChange={changed} />);
  await act(async () => more()!.click()); expect(changed.mock.calls).toEqual([[true]]); expect(snippet().dataset.expanded).toBe('false');
  await render(<CodeSnippet {...folding} expanded onExpandedChange={changed} />); expect(snippet().dataset.expanded).toBe('true'); expect(changed).toHaveBeenCalledOnce();
  await render(<CodeSnippet key="second" {...folding} defaultExpanded />); expect(snippet().dataset.expanded).toBe('true');
});

it('[CODE-06] the listing is a stop for Tab with a role and a name only while it scrolls, and as long as it has the focus', async () => {
  vi.useFakeTimers(); stubObservers(); const size = giveListing(800);
  const measure = async () => act(async () => { report(FakeResizeObserver, [listing()]); vi.advanceTimersByTime(20); });
  await render(<CodeSnippet {...untitled} />); expect(attributes()).toEqual(['group', 'Request body', '0', 'end']);
  size.code = 200; await measure(); expect(attributes()).toEqual([null, null, null, 'none']);
  size.code = 800; await measure(); await act(async () => listing().focus()); size.code = 200; await measure(); expect(attributes()).toEqual(['group', 'Request body', '0', 'none']);
  await act(async () => listing().blur()); expect(attributes()).toEqual([null, null, null, 'none']);
});

it('[CODE-07] the application colours the code, and the button still copies the text', async () => {
  const writeText = vi.fn(() => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const renderCode = vi.fn((code: string) => <b className="hw-code-token-string">{code.length}</b>);
  await render(<CodeSnippet {...untitled} code={'a\r\nb'} lineNumbers renderCode={renderCode} />); expect(listing().innerHTML).toBe('<code><b class="hw-code-token-string">3</b></code>'); expect(renderCode).toHaveBeenLastCalledWith('a\nb');
  await act(async () => container.querySelector<HTMLButtonElement>('.hw-copy button')!.click()); expect(writeText.mock.calls).toEqual([['a\r\nb']]);
});

it('[CODE-08] wrapped code has no stop for Tab; one line leaves out what belongs to a block and says so', async () => {
  vi.useFakeTimers(); stubObservers(); giveListing(800);
  await render(<CodeSnippet {...untitled} wrap />); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.wrapped);
  await render(<CodeSnippet {...untitled} />); expect(attributes()).toEqual(['group', 'Request body', '0', 'end']); expect(warn).not.toHaveBeenCalled();
  await render(<CodeSnippet {...untitled} code="npm run build" variant="single-line" />); listing().removeAttribute('data-overflow'); listing().removeAttribute('style'); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.singleLine); expect(warn).not.toHaveBeenCalled();
  await render(<CodeSnippet {...requestBody} {...folding} code={'one\ntwo\nthree'} variant="single-line" wrap lineNumbers />);
  expect([snippet().childElementCount, more(), listing().innerHTML, snippet().hasAttribute('data-wrap')]).toEqual([2, null, '<code>one\ntwo\nthree</code>', false]);
  expect(warnings().map(message => /ignores "\w+"|line break/.exec(message)![0])).toEqual(['ignores "title"', 'ignores "wrap"', 'ignores "lineNumbers"', 'ignores "visibleLines"', 'line break']);
});

it('[CODE-09] a missing text is reported once: without a name there is no copy button, and without both labels nothing is folded away', async () => {
  await render(<CodeSnippet code={requestBody.code} label="" visibleLines={2} expandLabel="Show all" />);
  expect(snippet().childElementCount).toBe(1); expect(snippet().hasAttribute('data-expanded')).toBe(false); expect(listing().hasAttribute('aria-label')).toBe(false);
  expect(warnings().map(message => /requires "(\w+)"/.exec(message)![1])).toEqual(['label', 'copyLabel', 'copiedMessage', 'failedMessage', 'collapseLabel']);
  resetTextWarnings(); warn.mockClear();
  await render(<HawiyahProvider texts={{ copiedMessage: 'Done', failedMessage: 'Failed' }}><CodeSnippet code="a" label="Command" copyLabel="Copy" /></HawiyahProvider>); expect(container.querySelector('.hw-copy button')!.getAttribute('aria-label')).toBe('Copy'); expect(warn).not.toHaveBeenCalled();
});

it('[CODE-10] a server prints the whole code, open and with its stop for Tab; the browser folds it after hydration', async () => {
  const node = <CodeSnippet {...folding} />, host = document.createElement('div'); host.innerHTML = renderToString(node); document.body.append(host);
  expect(contentMarkup(host.firstElementChild!)).toBe(requestBodyMarkup.untitled);
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined); let hydrated: Root;
  await act(async () => { hydrated = hydrateRoot(host, node, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect((host.firstElementChild as HTMLElement).dataset.expanded).toBe('false');
  await act(async () => hydrated!.unmount()); host.remove();
});
