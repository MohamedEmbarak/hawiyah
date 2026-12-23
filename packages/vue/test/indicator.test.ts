import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Indicator } from '../src/index.js';
import { contentMarkup, indicatorMarkup } from '../../core/test/fixtures/content-markup.js';

const apps: App[] = []; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); return container.firstElementChild!; }
const person = { default: () => h('b', 'SA') }, markup = (props: Record<string, unknown>, slots?: Record<string, () => VNodeChild>) => contentMarkup(mount(() => h(Indicator, props, slots)));

it('[INDICATOR-04] a count or a dot stands on the corner of the element, with its meaning in words after it', () => {
  expect(markup({ count: 3, anchor: 'circle', label: '3 open requests' }, person)).toBe(indicatorMarkup.count); expect(markup({ dot: true, tone: 'success', placement: 'bottom-start', label: 'Online' }, person)).toBe(indicatorMarkup.dot);
  expect(markup({ count: 3 }, person)).toBe(indicatorMarkup.silent); expect(markup({ count: 0, label: '0 open requests' }, person)).toBe(indicatorMarkup.nothing);
  expect(warn).not.toHaveBeenCalled();
});

it('[INDICATOR-05] alone in a line the number is read as it stands, or its words in its place, and nothing to tell writes nothing', () => {
  expect(markup({ count: 12 })).toBe(indicatorMarkup.alone); expect(markup({ count: 12, tone: 'neutral', label: '12 open requests' })).toBe(indicatorMarkup.aloneWords);
  expect(markup({ count: 0, label: 'No open requests' })).toBe(indicatorMarkup.empty); expect(markup({ count: 0 })).toBe(indicatorMarkup.empty);
});

it('[INDICATOR-06] a dot without words is reported, but not on a button, whose name says it', () => {
  markup({ dot: true }, { default: () => h('button', { 'aria-label': 'Messages, 3 new' }) }); expect(warn).not.toHaveBeenCalled();
  const own = mount(() => h(Indicator, { dot: true, id: 'own', class: 'mine' }, person)); expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toContain('Indicator requires "label"');
  expect([own.id, [...own.classList].sort()]).toEqual(['own', ['hw-indicator', 'mine']]);
});

it('[INDICATOR-07] the server prints the same markup, and hydration changes nothing', async () => {
  const render = () => h('h2', ['Requests ', h(Indicator, { count: 12 })]), host = document.createElement('div'); document.body.append(host); host.innerHTML = await renderToString(createSSRApp({ render }));
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render }); apps.push(app); app.mount(host); await nextTick();
  expect(contentMarkup(host.querySelector('.hw-indicator')!)).toBe(indicatorMarkup.alone); expect(host.textContent).toBe('Requests 12'); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
});
