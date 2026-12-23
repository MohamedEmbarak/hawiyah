import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createTabs } from '../src/index.js';
import type { TabsOptions } from '../src/index.js';
import { layOutTabs, readTabs, shown, tabItems, tabTexts, testTabs } from '../../core/test/fixtures/tabs.js';
import type { TabGiven } from '../../core/test/fixtures/tabs.js';

const ends: Array<() => void> = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { for (const end of ends.splice(0)) end(); expect(warn).not.toHaveBeenCalled(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const wait = () => new Promise(resolve => { setTimeout(resolve, 35); });

/** The markup an author writes: a named list and a panel for each tab. */
const authored = ({ list = '', root = '', items = tabItems as readonly TabGiven[], action = '' } = {}) => `<div class="hw-tabs" data-hw="tabs" data-hw-overflow-label="${tabTexts.overflowLabel}"${root}><div class="hw-tab-list" role="tablist" aria-label="${tabTexts.label}"${list}>${items.map(({ value, label, icon, disabled }) => `<button type="button" class="hw-tab" role="tab" data-hw-value="${value}" aria-controls="${value}-panel"${disabled ? ' disabled=""' : ''}>${icon ? `<span class="hw-icon" data-icon="${icon}" data-size="sm" aria-hidden="true"></span><span class="hw-tab-label">${label}</span>` : label}</button>`).join('')}</div>${action && `<div class="hw-tab-actions"><button type="button">${action}</button></div>`}${items.map(({ value, content }) => `<section class="hw-tab-panel" role="tabpanel" id="${value}-panel">${content}</section>`).join('')}</div>`;
function setup(source = authored(), options: TabsOptions = {}) { document.body.innerHTML = source; const root = document.querySelector<HTMLElement>('.hw-tabs')!; const controller = createTabs(root, options); ends.push(controller.destroy); return { root, controller, ...readTabs(document) }; }

testTabs(async ({ items = tabItems, action = '', value, activationMode, overflow }) => {
  const changed: string[] = [], container = document.createElement('div'); container.innerHTML = authored({ items, action }); document.body.append(container);
  ends.push(createTabs(container.querySelector<HTMLElement>('.hw-tabs')!, { value, activationMode, overflow, onValueChange: next => { changed.push(next); } }).destroy);
  return { container, changed, run: async step => { step(); await wait(); } };
});

it('[tabs-disabled-focusable] a disabled button can be reached while the controller runs, and is the same again afterwards', async () => {
  const items = tabItems.map(item => item.value === 'documents' ? { ...item, disabled: true } : item), source = authored({ items }), { tabs, controller, root } = setup(source); const state = () => [tabs[1]!.disabled, tabs[1]!.getAttribute('aria-disabled')];
  expect(state()).toEqual([false, 'true']); controller.select('documents'); expect(controller.value).toBe('details');
  // The application makes it available, and off again in either way.
  tabs[1]!.removeAttribute('aria-disabled'); await wait(); controller.select('documents'); expect(controller.value).toBe('documents'); tabs[1]!.setAttribute('aria-disabled', 'true'); await wait(); expect(controller.value).toBe('details');
  // A native disabled button cannot have the focus, so the keys pass over it.
  tabs[2]!.disabled = true; await wait(); tabs[1]!.focus(); tabs[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); expect(document.activeElement).toBe(tabs[3]); tabs[2]!.disabled = false;
  controller.destroy(); expect(state()).toEqual([true, null]); expect(root.outerHTML).toBe(source);
});

it('[tabs-vertical-layout] the root and the bar take the orientation of the list, follow it, and give back what the author wrote', async () => {
  const source = authored({ list: ' aria-orientation="vertical"' }); const { root, bar, list, controller } = setup(source); const read = () => [root.dataset.orientation, bar.dataset.orientation];
  expect(read()).toEqual(['vertical', 'vertical']); list.setAttribute('aria-orientation', 'horizontal'); await wait(); expect(read()).toEqual([undefined, 'horizontal']); list.setAttribute('aria-orientation', 'vertical'); await wait(); expect(read()).toEqual(['vertical', 'vertical']);
  controller.destroy(); expect(document.body.innerHTML).toBe(source); const whole = authored({ list: ' aria-orientation="vertical"', root: ' data-orientation="vertical"' }); const written = setup(whole); expect(written.root.dataset.orientation).toBe('vertical'); written.controller.destroy(); expect(document.body.innerHTML).toBe(whole);
});

it('[tabs-icon] an entry of the menu shows the icon and the text of its tab, and follows both', async () => {
  layOutTabs(300); const { bar, tabs, entries } = setup(); const visible = () => entries.filter(entry => !entry.hidden).map(shown);
  expect(tabs.map(shown)).toEqual([['icon folder-01 sm true', 'hw-tab-label: Details'], ['Documents'], ['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]);
  expect(visible()).toEqual([['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]); expect(bar.dataset.truncated).toBe('true');
  tabs[2]!.querySelector('.hw-icon')!.setAttribute('data-icon', 'calendar-03'); tabs[3]!.textContent = 'Fees'; tabs[4]!.setAttribute('aria-label', 'Messages, 3 new'); await wait(); expect(visible()).toEqual([['icon calendar-03 sm true', 'hw-tab-label: History'], ['Fees'], ['Messages, 3 new']]);
});
