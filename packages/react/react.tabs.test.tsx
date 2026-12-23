import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Tabs } from './src/index.js';
import { layOutTabs, readTabs, shown, tabItems, tabTexts } from '../core/test/fixtures/tabs.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); expect(warn).not.toHaveBeenCalled(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const wait = () => act(async () => { await new Promise(resolve => { setTimeout(resolve, 35); }); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const render = (next: ReactNode) => act(() => root.render(next));
  await render(node); return { container, render };
}

it('[tabs-vertical-layout] the root of a column says so, and only of a column', async () => {
  const { container, render } = await mount(<Tabs {...tabTexts} items={tabItems} orientation="vertical" className="own" />); const { root, bar, list } = readTabs(container); const read = () => [root.dataset.orientation, bar.dataset.orientation, list.getAttribute('aria-orientation')];
  expect(root.className).toBe('hw-tabs own'); expect(read()).toEqual(['vertical', 'vertical', 'vertical']);
  await render(<Tabs {...tabTexts} items={tabItems} />); expect(read()).toEqual([undefined, 'horizontal', 'horizontal']);
});

it('[tabs-icon] an icon stands before the label, in the row and in the menu, and a tab without one keeps its markup', async () => {
  layOutTabs(300); const { container } = await mount(<Tabs {...tabTexts} items={tabItems} />); const { bar, tabs, entries } = readTabs(container);
  expect(tabs.map(shown)).toEqual([['icon folder-01 sm true', 'hw-tab-label: Details'], ['Documents'], ['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]);
  expect(entries.map(shown)).toEqual([['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]); expect(bar.dataset.truncated).toBe('true'); expect(container.querySelector('[role=tab][aria-label]')).toBeNull();
});

it('[tabs-ssr] renders every tab on the server and hydrates without a mismatch', async () => {
  const node = <Tabs {...tabTexts} id="request" items={tabItems} orientation="vertical" defaultValue="history" />; const container = document.createElement('div'); container.innerHTML = renderToString(node); document.body.append(container); const served = container.innerHTML;
  const { root, tabs, entries, panels } = readTabs(container); expect(root.dataset.orientation).toBe('vertical'); expect(tabs.map(tab => tab.textContent)).toEqual(tabItems.map(item => item.label)); expect(entries).toEqual([]); expect(panels.filter(panel => !panel.hidden).map(panel => panel.textContent)).toEqual(['History panel']);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); await act(() => { roots.push(hydrateRoot(container, node)); }); await wait(); expect(error).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served);
});
