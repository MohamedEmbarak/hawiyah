import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue';
import type { App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { CodeSnippet, createHawiyah } from '../src/index.js';
import { contentMarkup, giveListing, moreMarkup, requestBody, requestBodyMarkup } from '../../core/test/fixtures/content-markup.js';
import { FakeResizeObserver, report, stubObservers } from '../../core/test/fixtures/layout.js';

const apps: App[] = []; let container: HTMLElement; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
type Props = Record<string, unknown>; type Slots = Record<string, (scope: { code: string }) => unknown>;
/** Mounts the component. The function it returns renders it with other properties. */
async function mount(props: Props, slots?: Slots, texts?: object) {
  container = document.createElement('div'); document.body.append(container); const state = shallowRef(props);
  const app = createApp({ render: () => h(CodeSnippet as never, state.value, slots) }); if (texts) app.use(createHawiyah({ texts })); apps.push(app); app.mount(container); await nextTick();
  return async (next: Props) => { state.value = next; await nextTick(); };
}
const snippet = () => container.querySelector<HTMLElement>('.hw-code-snippet')!, listing = () => container.querySelector('pre')!, more = () => container.querySelector<HTMLButtonElement>('.hw-code-block-more button');
const click = async (button: HTMLButtonElement) => { button.click(); await nextTick(); await nextTick(); };
const warnings = () => (warn.mock.calls as unknown[][]).map(([message]) => String(message));
const { title: _, ...untitled } = requestBody, folding = { ...untitled, visibleLines: 2, expandLabel: 'Show all', collapseLabel: 'Show less' };
const attributes = () => ['role', 'aria-label', 'tabindex', 'data-overflow'].map(name => listing().getAttribute(name));
const clipboard = () => { const writeText = vi.fn(() => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } }); return writeText; };

it('[CODE-01] the title and the copy button stand above the listing; without a title the button follows it', async () => {
  const update = await mount(requestBody); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.titled);
  await update(untitled); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.untitled); expect(warn).not.toHaveBeenCalled();
});

it('[CODE-02] the button copies the code as it was given, also when its lines are numbered and folded away', async () => {
  const writeText = clipboard(), code = 'one\r\ntwo\r\nthree\r\n';
  await mount({ ...folding, code, lineNumbers: true }); expect(snippet().dataset.expanded).toBe('false');
  await click(container.querySelector<HTMLButtonElement>('.hw-copy button')!); expect(writeText.mock.calls).toEqual([[code]]);
  await vi.waitFor(() => expect(container.querySelector('[role="status"]')!.textContent).toBe('Copied'));
});

it('[CODE-03] with lineNumbers every line is an element with its line break, and the text stays the code', async () => {
  const update = await mount({ ...untitled, lineNumbers: true }); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.numbered); expect(listing().textContent).toBe(requestBody.code);
  await update({ ...untitled, code: 'one\r\n\r\ntwo', lineNumbers: true }); expect([...container.querySelectorAll('.hw-code-line')].map(line => line.textContent)).toEqual(['one\n', '\n', 'two']);
});

it('[CODE-04] a longer block is folded to the lines asked for, with a button that shows the others', async () => {
  const reveal = vi.fn(); Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: reveal });
  const changed = vi.fn(); const update = await mount({ ...folding, 'onUpdate:expanded': changed });
  expect([snippet().dataset.expanded, listing().style.getPropertyValue('--hw-code-snippet-lines'), listing().textContent]).toEqual(['false', '2', requestBody.code]);
  expect(contentMarkup(snippet().lastElementChild!)).toBe(moreMarkup('Show all', false)); expect(changed).not.toHaveBeenCalled();
  await click(more()!); expect(snippet().dataset.expanded).toBe('true'); expect(contentMarkup(snippet().lastElementChild!)).toBe(moreMarkup('Show less', true)); expect(reveal).not.toHaveBeenCalled();
  // The block can be far above the page when it folds again.
  await click(more()!); expect(changed.mock.calls).toEqual([[true], [false]]); expect(reveal.mock.contexts).toEqual([snippet()]); delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  await update({ ...folding, visibleLines: 3 }); expect(more()).toBeNull(); expect(snippet().hasAttribute('data-expanded')).toBe(false); expect(listing().style.getPropertyValue('--hw-code-snippet-lines')).toBe('');
});

it('[CODE-05] the application holds the expanded state, or gives its start', async () => {
  const changed = vi.fn(); const update = await mount({ ...folding, expanded: false, 'onUpdate:expanded': changed });
  await click(more()!); expect(changed.mock.calls).toEqual([[true]]); expect(snippet().dataset.expanded).toBe('false');
  await update({ ...folding, expanded: true, 'onUpdate:expanded': changed }); expect(snippet().dataset.expanded).toBe('true'); expect(changed).toHaveBeenCalledOnce();
  await mount({ ...folding, defaultExpanded: true }); expect(snippet().dataset.expanded).toBe('true');
});

it('[CODE-06] the listing is a stop for Tab with a role and a name only while it scrolls, and as long as it has the focus', async () => {
  vi.useFakeTimers(); stubObservers(); const size = giveListing(800);
  const measure = async () => { report(FakeResizeObserver, [listing()]); vi.advanceTimersByTime(20); await nextTick(); };
  await mount(untitled); expect(attributes()).toEqual(['group', 'Request body', '0', 'end']);
  size.code = 200; await measure(); expect(attributes()).toEqual([null, null, null, 'none']);
  size.code = 800; await measure(); listing().focus(); size.code = 200; await measure(); expect(attributes()).toEqual(['group', 'Request body', '0', 'none']);
  listing().blur(); await nextTick(); expect(attributes()).toEqual([null, null, null, 'none']);
});

it('[CODE-07] the application colours the code, and the button still copies the text', async () => {
  const writeText = clipboard(), code = vi.fn(({ code }: { code: string }) => h('b', { class: 'hw-code-token-string' }, code.length));
  await mount({ ...untitled, code: 'a\r\nb', lineNumbers: true }, { code }); expect(listing().innerHTML).toBe('<code><b class="hw-code-token-string">3</b></code>'); expect(code).toHaveBeenLastCalledWith({ code: 'a\nb' });
  await click(container.querySelector<HTMLButtonElement>('.hw-copy button')!); expect(writeText.mock.calls).toEqual([['a\r\nb']]);
});

it('[CODE-08] wrapped code has no stop for Tab; one line leaves out what belongs to a block and says so', async () => {
  vi.useFakeTimers(); stubObservers(); giveListing(800);
  const update = await mount({ ...untitled, wrap: true }); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.wrapped);
  await update(untitled); await nextTick(); expect(attributes()).toEqual(['group', 'Request body', '0', 'end']); expect(warn).not.toHaveBeenCalled();
  await update({ ...untitled, code: 'npm run build', variant: 'single-line' }); await nextTick(); listing().removeAttribute('data-overflow'); listing().removeAttribute('style'); expect(contentMarkup(snippet())).toBe(requestBodyMarkup.singleLine); expect(warn).not.toHaveBeenCalled();
  await update({ ...requestBody, ...folding, title: requestBody.title, code: 'one\ntwo\nthree', variant: 'single-line', wrap: true, lineNumbers: true });
  expect([snippet().childElementCount, more(), listing().innerHTML, snippet().hasAttribute('data-wrap')]).toEqual([2, null, '<code>one\ntwo\nthree</code>', false]);
  expect(warnings().map(message => /ignores "\w+"|line break/.exec(message)![0])).toEqual(['ignores "title"', 'ignores "wrap"', 'ignores "lineNumbers"', 'ignores "visibleLines"', 'line break']);
});

it('[CODE-09] a missing text is reported once: without a name there is no copy button, and without both labels nothing is folded away', async () => {
  await mount({ code: requestBody.code, label: '', visibleLines: 2, expandLabel: 'Show all' });
  expect(snippet().childElementCount).toBe(1); expect(snippet().hasAttribute('data-expanded')).toBe(false); expect(listing().hasAttribute('aria-label')).toBe(false);
  expect(warnings().map(message => /requires "(\w+)"/.exec(message)![1])).toEqual(['label', 'copyLabel', 'copiedMessage', 'failedMessage', 'collapseLabel']);
  resetTextWarnings(); warn.mockClear();
  await mount({ code: 'a', label: 'Command', copyLabel: 'Copy' }, undefined, { copiedMessage: 'Done', failedMessage: 'Failed' }); expect(container.querySelector('.hw-copy button')!.getAttribute('aria-label')).toBe('Copy'); expect(warn).not.toHaveBeenCalled();
});

it('[CODE-10] a server prints the whole code, open and with its stop for Tab; the browser folds it after hydration', async () => {
  const render = () => h(CodeSnippet, folding), host = document.createElement('div'); document.body.append(host); host.innerHTML = await renderToString(createSSRApp({ render }));
  expect(contentMarkup(host.firstElementChild!)).toBe(requestBodyMarkup.untitled);
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render }); apps.push(app); app.mount(host); await nextTick();
  expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect((host.firstElementChild as HTMLElement).dataset.expanded).toBe('false');
});
