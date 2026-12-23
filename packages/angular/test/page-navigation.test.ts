import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';
import { guidePages, testPageNavigation } from '../../core/test/fixtures/page-navigation';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

testPageNavigation(pages => page('<hw-page-navigation [label]="pages.label ?? \'\'" [previous]="pages.previous" [next]="pages.next" />', { pages }).root);

it('[pagination-neighbour-titles] an aria-label or aria-labelledby names the landmark too, and a missing name is asked for once, only where links show', () => {
  const warnings = missingTextWarnings(), links = '[previous]="previous" [next]="next"', name = (attributes: string) => { const { root } = page(`<hw-page-navigation ${attributes} />`, guidePages), nav = root.querySelector('nav'), host = root.querySelector('hw-page-navigation')!; return [nav?.getAttribute('aria-label'), nav?.getAttribute('aria-labelledby'), host.hasAttribute('aria-label') || host.hasAttribute('aria-labelledby')]; };
  expect(name(`${links} aria-label="Guide"`)).toEqual(['Guide', null, false]); expect(name(`${links} aria-labelledby="heading"`)).toEqual([null, 'heading', false]); expect(name('')).toEqual([undefined, undefined, false]); expect(warnings).toEqual([]);
  expect(name(links)).toEqual([null, null, false]); name(links); expect(warnings).toEqual([expect.stringContaining('hw-page-navigation requires "label"')]);
});

it('[pagination-neighbour-titles] follows the page the application shows', () => {
  const { root, update } = page<{ previous?: object; next?: object }>('<hw-page-navigation label="Pages" [previous]="$any(previous)" [next]="$any(next)" />', { previous: undefined, next: guidePages.next }), shown = () => [...root.querySelectorAll('a')].map(link => link.textContent);
  expect(shown()).toEqual(['Next page Fees']); update({ previous: guidePages.previous, next: undefined }); expect(shown()).toEqual(['Previous page Conditions']); update({ previous: undefined }); expect(root.querySelector('nav')).toBeNull();
});
