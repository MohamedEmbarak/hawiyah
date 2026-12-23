import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { ResultList } from './src/index.js';
import { contentMarkup, searchResults, searchResultsMarkup, searchSections } from '../core/test/fixtures/content-markup.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const render = (node: ReactNode) => act(async () => root.render(node));
const { items, label, query } = searchResults;

it('[RESULT-01] each entry is a heading with its link, a description and its details in one list; a document has an icon, another entry its picture', async () => {
  await render(<ResultList label={label} items={items} />);
  expect(contentMarkup(container.firstElementChild!)).toBe(searchResultsMarkup.list); expect(warn).not.toHaveBeenCalled();
});

it('[RESULT-02] sections have their own headings and lists, the titles of the entries stand one level below, and an empty section is left out', async () => {
  await render(<ResultList id="found" label={label} query={query} sections={searchSections} />); expect(contentMarkup(container.firstElementChild!)).toBe(searchResultsMarkup.sections);
  await render(<ResultList sections={searchSections} />); expect(container.firstElementChild!.hasAttribute('role')).toBe(false); expect(warn).not.toHaveBeenCalled();
});

it('[RESULT-03] every place of every word is marked in a title and a description that are strings, and nodes are left alone', async () => {
  const words = () => [...container.querySelectorAll('mark')].map(mark => mark.textContent);
  await render(<ResultList label={label} query="  الرخصة  اصدار " items={[{ id: 'a', title: 'إصدار رخصة', description: 'مدة إصدار الرخصة' }, { id: 'b', title: <b>إصدار</b> }]} />); expect(words()).toEqual(['إصدار', 'إصدار', 'الرخصة']);
  expect(container.querySelector('.hw-result-description')!.textContent).toBe('مدة إصدار الرخصة');
  for (const empty of ['', '  ', undefined]) { await render(<ResultList label={label} query={empty} items={items} />); expect(words()).toEqual([]); }
});

it('[RESULT-04] the application adds content after the description, and buttons below the details', async () => {
  await render(<ResultList label={label} items={items} renderItem={(item, index) => <i>{index} {item.id}</i>} renderActions={item => item.href && <a href={`${item.href}/start`}>Start {item.id}</a>} />);
  const [first, second] = [...container.querySelectorAll('.hw-result-body')];
  expect([...first!.children].map(part => part.className || part.localName)).toEqual(['hw-result-title', 'hw-result-description', 'i', 'hw-result-metadata', 'hw-result-actions']);
  expect(first!.querySelector('i')!.textContent).toBe('0 renew'); expect(first!.lastElementChild!.innerHTML).toBe('<a href="/renew/start">Start renew</a>'); expect(second!.querySelector('.hw-result-actions')).toBeNull();
});

it('[RESULT-05] the compact form prints the title and the details only', async () => {
  await render(<ResultList label={label} items={items} variant="compact" />); const [first, second] = [...container.querySelectorAll('.hw-result')];
  expect(container.firstElementChild!.getAttribute('data-variant')).toBe('compact'); expect([...first!.querySelector('.hw-result-body')!.children].map(part => part.className)).toEqual(['hw-result-title', 'hw-result-metadata']);
  expect([first!.childElementCount, second!.childElementCount]).toEqual([1, 1]);
});

it('[RESULT-06] the list has a name: its label, or that of a heading of the page; a missing one is reported once', async () => {
  await render(<ResultList items={items} aria-labelledby="results" className="own" />); expect([container.firstElementChild!.getAttribute('aria-labelledby'), container.firstElementChild!.className]).toEqual(['results', 'hw-result-list own']); expect(warn).not.toHaveBeenCalled();
  await render(<ResultList items={items} label="" />); await render(<ResultList items={[...items]} label="" />); expect((warn.mock.calls as unknown[][]).map(([message]) => /requires "(\w+)"/.exec(String(message))![1])).toEqual(['label']); expect(container.firstElementChild!.hasAttribute('aria-label')).toBe(false);
});

it('[RESULT-07] the server prints the same markup, and hydration changes nothing', async () => {
  const node = <ResultList id="found" label={label} query={query} sections={searchSections} />, host = document.createElement('div'); host.innerHTML = renderToString(node); document.body.append(host);
  expect(contentMarkup(host.firstElementChild!)).toBe(searchResultsMarkup.sections);
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined); let hydrated: Root;
  await act(async () => { hydrated = hydrateRoot(host, node, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(contentMarkup(host.firstElementChild!)).toBe(searchResultsMarkup.sections);
  await act(async () => hydrated!.unmount()); host.remove();
});
