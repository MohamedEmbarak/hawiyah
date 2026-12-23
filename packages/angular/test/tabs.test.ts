import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, replayed } from './fixtures/page';
import { layOutTabs, readTabs, shown, tabItems, tabTexts, testRenderedTabs, testTabs } from '../../core/test/fixtures/tabs';
import type { RenderedTabs, TabsGiven } from '../../core/test/fixtures/tabs';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const state = { items: tabItems, texts: tabTexts };
const tabs = '@for (item of items; track item.value) {<hw-tab [value]="item.value" [label]="item.label" [icon]="item.icon">{{ item.content }}</hw-tab>}';

const wait = () => new Promise(resolve => { setTimeout(resolve, 35); });
async function mountTabs(given: TabsGiven): Promise<RenderedTabs> {
  const changed: string[] = [], view = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel" [value]="given.value ?? ''" [activationMode]="given.activationMode ?? 'automatic'" [overflow]="given.overflow ?? 'menu'" [align]="given.align ?? 'start'" [mount]="given.mount ?? 'all'" (valueChange)="changed.push($event)">
    @if (given.action) {<button type="button" hwTabsActions>{{ given.action }}</button>}
    @for (item of given.items ?? items; track item.value; let index = $index) {<hw-tab [value]="item.value" [label]="item.label" [icon]="item.icon" [disabled]="item.disabled">@if (given.numbered) {<ng-template hwTabLabel>{{ item.label }} <b>{{ index + 1 }}</b></ng-template>}<ng-template hwTabContent>{{ item.content }}</ng-template></hw-tab>}</hw-tabs>`, { ...state, given, changed });
  return { container: view.root, changed, update: async next => view.update({ given: { ...view.state.given, ...next } }), run: async step => { step(); view.update(); await wait(); view.update(); } };
}
testTabs(mountTabs); testRenderedTabs(mountTabs);

it('[tabs-label-content] the template of a label knows whether its tab is selected, in the row and in the menu', async () => {
  layOutTabs(300); const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel" value="payments">@for (item of items; track item.value) {<hw-tab [value]="item.value" [label]="item.label"><ng-template hwTabLabel let-selected>{{ item.value }} {{ selected }}</ng-template>{{ item.content }}</hw-tab>}</hw-tabs>`, state); update(); const { tabs: row, entries } = readTabs(container);
  const texts = ['details false', 'documents false', 'history false', 'payments true', 'messages false']; expect(row.map(tab => tab.textContent)).toEqual(texts); expect(entries.map(entry => entry.textContent)).toEqual(texts.slice(2)); row[0]!.click(); update(); expect(row[0]!.textContent).toBe('details true'); expect(row[3]!.textContent).toBe('payments false');
});

it('[tabs-label-content] tabs inside a panel keep their own templates', () => {
  const { root: container } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel"><hw-tab value="outer" label="Outer"><hw-tabs label="Inner" [overflowLabel]="texts.overflowLabel"><hw-tab value="inner" label="Inner"><ng-template hwTabLabel>Own inner</ng-template><ng-template hwTabContent>Inner part</ng-template></hw-tab></hw-tabs></hw-tab></hw-tabs>`, state);
  expect([...container.querySelectorAll('[role=tab]')].map(tab => tab.textContent)).toEqual(['Outer', 'Own inner']); expect([...container.querySelectorAll('[role=tabpanel]')].at(-1)!.textContent).toBe('Inner part');
});

it('[tabs-panel-mounting] content without a template is there in every mode, and the content of an active panel starts again', () => {
  const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel" mount="active"><hw-tab value="a" label="A"><ng-template hwTabContent><input></ng-template></hw-tab><hw-tab value="b" label="B">Plain</hw-tab></hw-tabs>`, state), { tabs: row, panels } = readTabs(container);
  expect(panels.map(panel => panel.textContent)).toEqual(['', 'Plain']); panels[0]!.querySelector('input')!.value = 'typed'; row[1]!.click(); update(); expect(panels[0]!.childElementCount).toBe(0); row[0]!.click(); update(); expect(panels[0]!.querySelector('input')!.value).toBe('');
});

it('[tabs-replay] a key and a press that hydration plays again do what they say', () => {
  const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel">${tabs}</hw-tabs>`, state), { tabs: row, more } = readTabs(container), selected = () => row.find(tab => tab.getAttribute('aria-selected') === 'true')!.textContent;
  row[0]!.focus(); row[0]!.dispatchEvent(replayed(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))); update(); expect(selected()).toBe('Documents'); expect(document.activeElement).toBe(row[1]);
  more.open = true; more.dispatchEvent(replayed(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))); update(); expect(more.open).toBe(false);
});

it('[tabs-change] a press on the selected tab reports nothing', () => {
  const changed: string[] = [], { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel" (valueChange)="changed.push($event)">${tabs}</hw-tabs>`, { ...state, changed }), { tabs: row } = readTabs(container);
  row[0]!.click(); update(); expect(changed).toEqual([]); row[1]!.click(); update(); row[1]!.click(); update(); expect(changed).toEqual(['documents']);
});

it('[tabs-vertical-layout] the root of a column says so, and only of a column', () => {
  const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel" [orientation]="orientation">${tabs}</hw-tabs>`, { ...state, orientation: 'vertical' }); const { root, bar, list } = readTabs(container); const read = () => [root.dataset['orientation'], bar.dataset['orientation'], list.getAttribute('aria-orientation')];
  expect(root.parentElement!.localName).toBe('hw-tabs'); expect(read()).toEqual(['vertical', 'vertical', 'vertical']); update({ orientation: 'horizontal' }); expect(read()).toEqual([undefined, 'horizontal', 'horizontal']);
});

it('[tabs-icon] an icon stands before the label, in the row and in the menu, and a tab without one keeps its markup', () => {
  layOutTabs(300); const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel">${tabs}</hw-tabs>`, state); update(); const { bar, tabs: row, entries } = readTabs(container);
  expect(row.map(shown)).toEqual([['icon folder-01 sm true', 'hw-tab-label: Details'], ['Documents'], ['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]);
  expect(entries.map(shown)).toEqual([['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]); expect(bar.dataset['truncated']).toBe('true'); expect(container.querySelector('[role=tab][aria-label]')).toBeNull();
});
