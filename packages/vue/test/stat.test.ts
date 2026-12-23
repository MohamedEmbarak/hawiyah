// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createCommentVNode, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Stat } from '../src/index.js';
import { contentMarkup, openRequests, statMarkup } from '../../core/test/fixtures/content-markup.js';

const apps: App[] = []; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const inside = (element: Element) => [...element.childNodes].map(contentMarkup).join('');
const mount = (render: () => VNodeChild) => { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); return container.firstElementChild!; };
const chart = () => h('b', 'chart');
const full = () => h(Stat, openRequests, { 'label-end': () => h('button', 'What counts?'), chart, actions: () => h('a', { href: '/requests' }, 'All requests'), default: () => h('p', 'Updated today') });

it('[STAT-03] every part stands in its place: icon, label, help, value with its unit, description, trend with its direction in words, chart, own content, action', () => {
  const root = mount(full); expect(inside(root)).toBe(statMarkup.full); expect(root.querySelector('.hw-stat-value')!.textContent).toBe('1,240 requests');
  expect(inside(mount(() => h(Stat, { label: 'Fees', value: 90, unitPlacement: 'start', trendDirection: 'none', trendLabel: 'Change:', chartLabel: openRequests.chartLabel }, { unit: () => h('i', { class: 'hw-riyal', 'aria-hidden': 'true' }), trend: () => [h('b', '3%'), ' less than in May'], chart })))).toBe(statMarkup.start);
  expect(warn).not.toHaveBeenCalled();
});
it('[STAT-04] a part without content is not there, also when its texts are given', () => {
  const nothing = () => createCommentVNode('v-if');
  expect(inside(mount(() => h(Stat, { label: 'Fees', value: 90, trendDirection: 'up', trendLabel: 'Up:', chartLabel: 'Fees', chartPlacement: 'bottom', unitPlacement: 'start' }, { 'label-end': nothing, trend: nothing, unit: nothing, chart: nothing, actions: nothing })))).toBe('<span class="hw-stat-label">Fees</span><strong class="hw-stat-value">90</strong>');
  expect(warn).not.toHaveBeenCalled();
});
it('[STAT-05] an arrow without its words and a chart without a name are reported once each', () => {
  const node = () => h(Stat, { label: 'Fees', value: '90', trend: '12%', trendDirection: 'down', trendTone: 'success' }, { chart });
  expect(inside(mount(node))).toBe('<span class="hw-stat-label">Fees</span><strong class="hw-stat-value">90</strong><span class="hw-stat-trend" data-direction="down" data-tone="success"><span aria-hidden="true" class="hw-icon" data-icon="arrow-down-02"></span>12%</span><div class="hw-stat-chart"><b>chart</b></div>');
  mount(node);
  expect(warn.mock.calls.map(([message]) => String(message))).toEqual([expect.stringContaining('Stat requires "trendLabel" when trendDirection is "down"'), expect.stringContaining('Stat requires "chartLabel" when a chart is given')]);
});
it('[STAT-06] the server prints the same markup, and hydration changes nothing', async () => {
  const host = document.createElement('div'); document.body.append(host); host.innerHTML = await renderToString(createSSRApp({ render: full })); expect(inside(host.firstElementChild!)).toBe(statMarkup.full);
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render: full }); apps.push(app); app.mount(host); await nextTick();
  expect(inside(host.firstElementChild!)).toBe(statMarkup.full); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
});
