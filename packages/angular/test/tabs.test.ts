import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page } from './fixtures/page';
import { layOutTabs, readTabs, shown, tabItems, tabTexts } from '../../core/test/fixtures/tabs';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const state = { items: tabItems, texts: tabTexts };
const tabs = '@for (item of items; track item.value) {<hw-tab [value]="item.value" [label]="item.label" [icon]="item.icon">{{ item.content }}</hw-tab>}';

it('[tabs-vertical-layout] the root of a column says so, and only of a column', () => {
  const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel" [orientation]="orientation">${tabs}</hw-tabs>`, { ...state, orientation: 'vertical' }); const { root, bar, list } = readTabs(container); const read = () => [root.dataset['orientation'], bar.dataset['orientation'], list.getAttribute('aria-orientation')];
  expect(root.parentElement!.localName).toBe('hw-tabs'); expect(read()).toEqual(['vertical', 'vertical', 'vertical']); update({ orientation: 'horizontal' }); expect(read()).toEqual([undefined, 'horizontal', 'horizontal']);
});

it('[tabs-icon] an icon stands before the label, in the row and in the menu, and a tab without one keeps its markup', () => {
  layOutTabs(300); const { root: container, update } = page(`<hw-tabs [label]="texts.label" [overflowLabel]="texts.overflowLabel">${tabs}</hw-tabs>`, state); update(); const { bar, tabs: row, entries } = readTabs(container);
  expect(row.map(shown)).toEqual([['icon folder-01 sm true', 'hw-tab-label: Details'], ['Documents'], ['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]);
  expect(entries.map(shown)).toEqual([['icon clock-01 sm true', 'hw-tab-label: History'], ['Payments'], ['Messages']]); expect(bar.dataset['truncated']).toBe('true'); expect(container.querySelector('[role=tab][aria-label]')).toBeNull();
});
