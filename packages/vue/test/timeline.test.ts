import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { createHawiyah, Timeline } from '../src/index.js';
import { contentMarkup, requestHistory, requestHistoryMarkup } from '../../core/test/fixtures/content-markup.js';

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
  const render = () => h(Timeline, requestHistory), host = document.createElement('div'); document.body.append(host);
  host.innerHTML = await renderToString(createSSRApp({ render }));
  expect(contentMarkup(host.firstElementChild!)).toBe(requestHistoryMarkup);
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render }); apps.push(app); app.mount(host); await nextTick();
  expect(contentMarkup(host.firstElementChild!)).toBe(requestHistoryMarkup); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
});
