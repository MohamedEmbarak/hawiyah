import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, replayed } from './fixtures/page';
import { paginationTexts, testPagination } from '../../core/test/fixtures/pagination';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const texts = Object.keys(paginationTexts).map(name => `[${name}]="texts.${name}"`).join(' ');
testPagination(async given => {
  const changed: number[] = [], view = page(`<hw-pagination ${texts} [page]="given.page ?? 1" [totalPages]="given.totalPages" [hasNextPage]="given.hasNextPage" [siblingCount]="given.siblingCount ?? 1" [disabled]="given.disabled" [hideOnSinglePage]="given.hideOnSinglePage"
    [showArrowLabels]="given.showArrowLabels" [getPageHref]="given.getPageHref" [getStatusLabel]="given.getStatusLabel" [display]="given.display ?? 'responsive'" (pageChange)="changed.push($event)" />`, { given, texts: paginationTexts, changed });
  return { root: view.root.querySelector<HTMLElement>('.hw-pagination')!, changed, update: async next => view.update({ given: { ...view.state.given, ...next } }), run: async step => { step(); view.update(); }, end: () => view.fixture.destroy() };
});

it('[pagination-replay] a key in the menu of a gap that hydration plays again moves the focus and closes the menu', () => {
  const view = page(`<hw-pagination ${texts} [page]="10" [totalPages]="20" />`, { texts: paginationTexts }), gap = view.root.querySelector('details')!, pages = [...gap.querySelectorAll<HTMLElement>('.hw-pagination-menu > *')];
  const key = (name: string) => { document.activeElement!.dispatchEvent(replayed(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))); view.update(); };
  gap.open = true; pages[0]!.focus(); key('ArrowDown'); expect(document.activeElement).toBe(pages[1]); key('Escape'); expect(gap.open).toBe(false); expect(document.activeElement).toBe(gap.querySelector('summary'));
});
