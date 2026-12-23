import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive, shallowRef } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Tabs } from '../src/index.js';
import type { TabItem } from '../src/index.js';
import { layOutTabs, readTabs, shown, tabItems, tabTexts, testRenderedTabs, testTabs } from '../../core/test/fixtures/tabs.js';
import type { RenderedTabs, TabsGiven } from '../../core/test/fixtures/tabs.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); expect(warn).not.toHaveBeenCalled(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const wait = async () => { await new Promise(resolve => { setTimeout(resolve, 35); }); await nextTick(); };
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}

async function mountTabs(given: TabsGiven): Promise<RenderedTabs> {
  const changed: string[] = [], props = shallowReactive<TabsGiven>({ ...given });
  const container = mount(() => { const { items = tabItems, value, action, numbered, ...rest } = props; return h(Tabs, { ...tabTexts, ...rest, items: items as TabItem[], defaultValue: value, 'onUpdate:modelValue': (next: string) => { changed.push(next); } }, {
    ...numbered ? { tab: ({ item, index }: { item: TabItem; index: number }) => [`${item.label} `, h('b', index + 1)] } : {}, ...action ? { actions: () => h('button', { type: 'button' }, action) } : {},
  }); });
  await nextTick(); return { container, changed, update: async next => { Object.assign(props, next); await nextTick(); }, run: async step => { step(); await wait(); } };
}
testTabs(mountTabs); testRenderedTabs(mountTabs);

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

it('[tabs-panel-mounting] the server writes the content of the selected panel alone in the two lazy modes, and the page takes it over', async () => {
  for (const [mode, count] of [['all', 5], ['visited', 1], ['active', 1]] as const) {
    const render = () => h(Tabs, { ...tabTexts, items: tabItems, defaultValue: 'history', mount: mode }, { panel: ({ item }: { item: TabItem }) => h('p', `${item.label} part`) }); const container = document.createElement('div'); container.innerHTML = await renderToString(createSSRApp({ render })); document.body.append(container);
    const served = container.innerHTML, { tabs, panels } = readTabs(container); expect(panels.filter(panel => panel.textContent)).toHaveLength(count); expect(panels.find(panel => !panel.hidden)!.textContent).toBe('History part'); expect(tabs.map(tab => tab.getAttribute('aria-controls'))).toEqual(panels.map(panel => panel.id));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const app = createSSRApp({ render }); apps.push(app); app.mount(container); await wait(); expect(error).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served);
  }
});

it('[tabs-label-content] the slot tab knows the item, its place and whether it is selected, in the row and in the menu', async () => {
  layOutTabs(300); const container = mount(() => h(Tabs, { ...tabTexts, items: tabItems, defaultValue: 'payments' }, { tab: ({ item, index, selected }: { item: TabItem; index: number; selected: boolean }) => `${index} ${item.value} ${selected}` })); await wait(); const { tabs, entries } = readTabs(container);
  const texts = ['0 details false', '1 documents false', '2 history false', '3 payments true', '4 messages false']; expect(tabs.map(tab => tab.textContent)).toEqual(texts); expect(entries.map(entry => entry.textContent)).toEqual(texts.slice(2)); tabs[0]!.click(); await wait(); expect(tabs[0]!.textContent).toBe('0 details true'); expect(tabs[3]!.textContent).toBe('3 payments false');
});

it('[tabs-bar-actions] a slot of actions that shows nothing adds no region', async () => {
  const on = shallowRef(false), container = mount(() => h(Tabs, { ...tabTexts, items: tabItems }, { actions: () => on.value ? [h('button', { type: 'button' }, 'Add')] : [] })); expect(container.querySelector('.hw-tab-actions')).toBeNull(); on.value = true; await nextTick(); expect(container.querySelector('.hw-tab-actions')!.textContent).toBe('Add');
});
