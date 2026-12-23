import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Tabs } from '../src/index.js';
import { layOutTabs, readTabs, shown, tabItems, tabTexts } from '../../core/test/fixtures/tabs.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); expect(warn).not.toHaveBeenCalled(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const wait = async () => { await new Promise(resolve => { setTimeout(resolve, 35); }); await nextTick(); };
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}

it('[tabs-vertical-layout] the root of a column says so, and only of a column', async () => {
  const orientation = shallowRef<'horizontal' | 'vertical'>('vertical'); const container = mount(() => h(Tabs, { ...tabTexts, items: tabItems, orientation: orientation.value, class: 'own' })); const { root, bar, list } = readTabs(container); const read = () => [root.dataset.orientation, bar.dataset.orientation, list.getAttribute('aria-orientation')];
  expect([...root.classList].sort()).toEqual(['hw-tabs', 'own']); expect(read()).toEqual(['vertical', 'vertical', 'vertical']);
  orientation.value = 'horizontal'; await nextTick(); expect(read()).toEqual([undefined, 'horizontal', 'horizontal']);
});

it('[tabs-icon] an icon stands before the label, in the row and in the menu, and a tab without one keeps its markup', async () => {
  layOutTabs(300); const container = mount(() => h(Tabs, { ...tabTexts, items: tabItems })); await nextTick(); const { bar, tabs, entries } = readTabs(container);
  expect(tabs.map(shown)).toEqual([['icon folder-01 sm true', 'hw-tab-label: Details'], ['Documents'], ['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]);
  expect(entries.map(shown)).toEqual([['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]); expect(bar.dataset.truncated).toBe('true'); expect(container.querySelector('[role=tab][aria-label]')).toBeNull();
});

it('[tabs-ssr] renders every tab on the server and hydrates without a mismatch', async () => {
  const render = () => h(Tabs, { ...tabTexts, id: 'request', items: tabItems, orientation: 'vertical', defaultValue: 'history' }); const container = document.createElement('div'); container.innerHTML = await renderToString(createSSRApp({ render })); document.body.append(container); const served = container.innerHTML;
  const { root, tabs, entries, panels } = readTabs(container); expect(root.dataset.orientation).toBe('vertical'); expect(tabs.map(tab => tab.textContent)).toEqual(tabItems.map(item => item.label)); expect(entries).toEqual([]); expect(panels.filter(panel => !panel.hidden).map(panel => panel.textContent)).toEqual(['History panel']);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const app = createSSRApp({ render }); apps.push(app); app.mount(container); await wait(); expect(error).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served);
});
