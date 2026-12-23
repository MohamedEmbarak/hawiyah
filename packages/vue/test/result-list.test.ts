import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { ResultList } from '../src/index.js';
import type { ResultListItem } from '../src/index.js';
import { contentMarkup, searchResults, searchResultsMarkup, searchSections } from '../../core/test/fixtures/content-markup.js';

const apps: App[] = []; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); return container; }
const { items, label, query } = searchResults;
type Scope = { item: ResultListItem; index: number };

it('[RESULT-01] each entry is a heading with its link, a description and its details in one list; a document has an icon, another entry its picture', () => {
  expect(contentMarkup(mount(() => h(ResultList, { label, items })).firstElementChild!)).toBe(searchResultsMarkup.list); expect(warn).not.toHaveBeenCalled();
});

it('[RESULT-02] sections have their own headings and lists, the titles of the entries stand one level below, and an empty section is left out', () => {
  expect(contentMarkup(mount(() => h(ResultList, { id: 'found', label, query, sections: searchSections })).firstElementChild!)).toBe(searchResultsMarkup.sections);
  expect(mount(() => h(ResultList, { sections: searchSections })).firstElementChild!.hasAttribute('role')).toBe(false); expect(warn).not.toHaveBeenCalled();
});

it('[RESULT-03] every place of every word is marked in a title and a description', () => {
  const words = (query: string | undefined, list: readonly ResultListItem[] = items) => [...mount(() => h(ResultList, { label, query, items: list })).querySelectorAll('mark')].map(mark => mark.textContent);
  expect(words('  الرخصة  اصدار ', [{ id: 'a', title: 'إصدار رخصة', description: 'مدة إصدار الرخصة' }])).toEqual(['إصدار', 'إصدار', 'الرخصة']); expect(document.querySelector('.hw-result-description')!.textContent).toBe('مدة إصدار الرخصة');
  for (const empty of ['', '  ', undefined]) expect(words(empty)).toEqual([]);
});

it('[RESULT-04] the application adds content after the description, and buttons below the details', () => {
  const container = mount(() => h(ResultList, { label, items }, { item: ({ item, index }: Scope) => h('i', `${index} ${item.id}`), actions: ({ item }: Scope) => item.href ? [h('a', { href: `${item.href}/start` }, `Start ${item.id}`)] : [] }));
  const [first, second] = [...container.querySelectorAll('.hw-result-body')];
  expect([...first!.children].map(part => part.className || part.localName)).toEqual(['hw-result-title', 'hw-result-description', 'i', 'hw-result-metadata', 'hw-result-actions']);
  expect(first!.querySelector('i')!.textContent).toBe('0 renew'); expect(first!.lastElementChild!.innerHTML).toBe('<a href="/renew/start">Start renew</a>'); expect(second!.querySelector('.hw-result-actions')).toBeNull();
});

it('[RESULT-05] the compact form prints the title and the details only', () => {
  const container = mount(() => h(ResultList, { label, items, variant: 'compact' })), [first, second] = [...container.querySelectorAll('.hw-result')];
  expect(container.firstElementChild!.getAttribute('data-variant')).toBe('compact'); expect([...first!.querySelector('.hw-result-body')!.children].map(part => part.className)).toEqual(['hw-result-title', 'hw-result-metadata']);
  expect([first!.childElementCount, second!.childElementCount]).toEqual([1, 1]);
});

it('[RESULT-06] the list has a name: its label, or that of a heading of the page; a missing one is reported once', () => {
  const list = mount(() => h(ResultList, { items, 'aria-labelledby': 'results', class: 'own' })).firstElementChild!; expect([list.getAttribute('aria-labelledby'), [...list.classList].sort()]).toEqual(['results', ['hw-result-list', 'own']]); expect(warn).not.toHaveBeenCalled();
  expect(mount(() => [h(ResultList, { items }), h(ResultList, { items })]).firstElementChild!.hasAttribute('aria-label')).toBe(false); expect((warn.mock.calls as unknown[][]).map(([message]) => /requires "(\w+)"/.exec(String(message))![1])).toEqual(['label']);
});

it('[RESULT-07] the server prints the same markup, and hydration changes nothing', async () => {
  const render = () => h(ResultList, { id: 'found', label, query, sections: searchSections }), host = document.createElement('div'); document.body.append(host); host.innerHTML = await renderToString(createSSRApp({ render }));
  expect(contentMarkup(host.firstElementChild!)).toBe(searchResultsMarkup.sections);
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render }); apps.push(app); app.mount(host); await nextTick();
  expect(contentMarkup(host.firstElementChild!)).toBe(searchResultsMarkup.sections); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
});
