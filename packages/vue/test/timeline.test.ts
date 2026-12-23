import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { createHawiyah, Timeline } from '../src/index.js';
import { contentMarkup, requestHandling, requestHandlingMarkup, requestHistory, requestHistoryMarkup } from '../../core/test/fixtures/content-markup.js';

const apps: App[] = []; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild, texts?: object) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); if (texts) app.use(createHawiyah({ texts })); apps.push(app); app.mount(container); return container;
}
const warnings = () => (warn.mock.calls as unknown[][]).map(([message]) => String(message));
const { completeLabel: _, upcomingLabel: __, ...plain } = requestHistory;

it('[TIMELINE-04] the state of a complete and an upcoming item is a hidden text in its heading; aria-current says the current one', () => {
  expect(contentMarkup(mount(() => h(Timeline, requestHistory)).querySelector('ol')!)).toBe(requestHistoryMarkup); expect(warn).not.toHaveBeenCalled();
});

it('[TIMELINE-05] without the texts nothing is printed and one warning names each; an item without a status needs none', () => {
  mount(() => h(Timeline, { ...plain, items: [{ id: 'a', title: 'Sent' }, { id: 'b', title: 'Read', status: 'current' }] })); expect(warn).not.toHaveBeenCalled();
  const container = mount(() => h(Timeline, { ...plain, items: [...plain.items, { id: 'second', title: 'Paid', status: 'complete' }] }));
  expect(container.querySelector('[data-hw-timeline-status]')).toBeNull(); expect(container.querySelector('h3')!.textContent).toBe('Received');
  expect(warnings()).toHaveLength(2); expect(warnings()[0]).toContain('"completeLabel"'); expect(warnings()[1]).toContain('"upcomingLabel"');
});

it('[TIMELINE-06] the root says that it is a list, takes native attributes and reads the texts of the provider', () => {
  const list = mount(() => h(Timeline, { ...plain, id: 'history', class: 'own' }), { completeLabel: 'Done', upcomingLabel: 'Later' }).querySelector('ol')!;
  expect([list.getAttribute('role'), list.id, [...list.classList].sort()]).toEqual(['list', 'history', ['hw-timeline', 'own']]);
  expect([...list.querySelectorAll('h3')].map(title => title.textContent)).toEqual(['Received Done', 'In review', 'Decision Later']);
});

it('[TIMELINE-07] the server prints the same markup, and hydration changes nothing', async () => {
  for (const [props, markup] of [[requestHistory, requestHistoryMarkup], [requestHandling, requestHandlingMarkup]] as const) {
    const render = () => h(Timeline, props), host = document.createElement('div'); document.body.append(host);
    host.innerHTML = await renderToString(createSSRApp({ render }));
    expect(contentMarkup(host.firstElementChild!)).toBe(markup);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render }); apps.push(app); app.mount(host); await nextTick();
    expect(contentMarkup(host.firstElementChild!)).toBe(markup); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
  }
});

it('[TIMELINE-09] an entry shows its icon, the word of its tone as a badge and the office before the date; a word without a tone is hidden and replaces the general one', () => {
  const list = mount(() => h(Timeline, requestHandling)).querySelector('ol')!;
  expect(contentMarkup(list)).toBe(requestHandlingMarkup); expect(list.querySelector('li')!.textContent).toBe('Returned Papers missingLicensing office 29 October 2026Add the lease.'); expect(warn).not.toHaveBeenCalled();
});

it('[TIMELINE-10] a tone that says something needs a word, and without it the general text stays; neutral and primary need none', () => {
  const entry = (tone: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info') => ({ id: tone, title: tone, tone, status: 'complete' as const });
  mount(() => h(Timeline, { ...requestHistory, items: [entry('neutral'), entry('primary')] })); expect(warn).not.toHaveBeenCalled();
  const list = mount(() => h(Timeline, { ...requestHistory, items: [entry('success'), entry('warning'), entry('danger'), entry('info'), { ...entry('info'), id: 'again' }] })).querySelector('ol')!;
  expect([...list.querySelectorAll('h3')].map(title => title.textContent)).toEqual(['success Complete', 'warning Complete', 'danger Complete', 'info Complete', 'info Complete']); expect(list.querySelector('.hw-badge')).toBeNull();
  expect(warnings()).toEqual(['success', 'warning', 'danger', 'info'].map(tone => expect.stringContaining(`Timeline requires "statusLabel" when an item has the tone "${tone}"`)));
});

it('[TIMELINE-11] without an icon only an entry with a tone has a marker of its own, and the size is written when it is given', () => {
  const list = mount(() => h(Timeline, { ...requestHistory, items: [{ id: 'a', title: 'Sent' }, { id: 'b', title: 'Returned', tone: 'danger', statusLabel: 'Papers missing' }] })).querySelector('ol')!;
  expect([...list.children].map(item => item.firstElementChild!.className)).toEqual(['', 'hw-timeline-marker']); expect([list.hasAttribute('data-size'), list.hasAttribute('data-markers')]).toEqual([false, false]);
  expect(mount(() => h(Timeline, { ...requestHistory, size: 'md', items: [{ id: 'a', title: 'Sent', icon: 'upload-01' }] })).querySelector('ol')!.dataset).toMatchObject({ size: 'md', markers: 'icon' });
});

it('[TIMELINE-12] #byline replaces the byline of the items it prints something for', () => {
  const list = mount(() => h(Timeline, { ...requestHistory, items: [{ id: 'a', title: 'Sent', byline: 'Sara', dateLabel: 'Today' }, { id: 'b', title: 'Read', byline: 'Fahad' }, { id: 'c', title: 'Paid' }] }, { byline: ({ item, index }: { item: { byline?: string }; index: number }) => index === 0 ? h('b', `${index} ${item.byline}`) : undefined })).querySelector('ol')!;
  expect([...list.children].map(item => contentMarkup(item).split('</h3>')[1])).toEqual(['<span class="hw-timeline-byline"><b>0 Sara</b></span> <time>Today</time></li>', '<span class="hw-timeline-byline">Fahad</span></li>', '</li>']);
});
