import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';
import { mixedTrail, readTrail, shownTrails, trailOf, trailTexts } from '../../core/test/fixtures/breadcrumb';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const shows = (container: ParentNode) => { const { truncated, items } = readTrail(container); return { truncated, items }; };
const names = '[label]="texts.label" [expandLabel]="texts.expandLabel"', state = { texts: trailTexts as Partial<typeof trailTexts> };

it('[breadcrumb-truncation] keeps every item in the list and marks the middle of a trail of more than three', () => {
  const { root, update } = page(`<hw-breadcrumb ${names} [items]="items" [visibleItems]="visibleItems" />`, { ...state, items: trailOf(3), visibleItems: 5 as number | false }); expect(shows(root)).toEqual(shownTrails.three);
  update({ items: trailOf(5) }); expect(shows(root)).toEqual(shownTrails.five); update({ items: trailOf(6) }); expect(shows(root)).toEqual(shownTrails.six);
  update({ visibleItems: 6 }); expect(readTrail(root).truncated).toBe('no'); update({ visibleItems: false, texts: { label: trailTexts.label } }); expect(shows(root)).toEqual(shownTrails.whole);
});

it('[breadcrumb-truncation] the button brings every item back, reports it once and hands the focus to the first of them', () => {
  const changed = vi.fn(), { root, update } = page(`<hw-breadcrumb ${names} [items]="items" (expandedChange)="changed($event)" />`, { ...state, items: trailOf(6), changed }); const { more, link } = readTrail(root);
  more!.focus(); more!.click(); update(); expect(shows(root)).toEqual(shownTrails.whole); expect(changed.mock.calls).toEqual([[true]]); expect(document.activeElement).toBe(link('Page 2'));
});

it('[breadcrumb-truncation] a bound trail opens and closes with the application, and never takes the focus from elsewhere', () => {
  const { root, state: host, update } = page(`<hw-breadcrumb ${names} [items]="items" [(expanded)]="open" />`, { ...state, items: trailOf(6), open: false }); update({ open: true }); expect(shows(root)).toEqual(shownTrails.whole); expect(document.activeElement).toBe(document.body);
  update({ open: false }); expect(shows(root)).toEqual(shownTrails.six); readTrail(root).more!.focus(); update({ open: true }); expect(document.activeElement).toBe(readTrail(root).link('Page 2')); update({ open: false }); readTrail(root).more!.click(); update(); expect(host.open).toBe(true); expect(document.activeElement).toBe(readTrail(root).link('Page 2'));
});

it('[breadcrumb-truncation] without a name for the button the whole trail shows, and the text is asked for once', () => {
  const { root, update } = page('<hw-breadcrumb label="Breadcrumb" [items]="items" />', { items: trailOf(6) }); update({ items: trailOf(7) });
  expect(readTrail(root).more).toBeNull(); expect(readTrail(root).truncated).toBe('no'); expect(missingTextWarnings()).toEqual([expect.stringContaining('expandLabel')]);
});

it('[breadcrumb-back-link] the link back leads to the nearest page above that has a link, in the words of the application', () => {
  const { root, update } = page(`<hw-breadcrumb ${names} [items]="items" [getBackLabel]="back" />`, { ...state, items: mixedTrail as { label: string; href?: string; disabled?: boolean }[], back: undefined as string | ((item: { label: string }) => string) | undefined }); expect([readTrail(root).back, readTrail(root).backIsFirst]).toEqual(['/services [arrow-left-01 turns sm true]Services', true]);
  update({ back: item => `Back to ${item.label}` }); expect(readTrail(root).back).toBe('/services [arrow-left-01 turns sm true]Back to Services'); update({ back: 'To {label}' }); expect(readTrail(root).back).toBe('/services [arrow-left-01 turns sm true]To Services');
  update({ items: [{ label: 'Archive' }, { label: 'Off', href: '/off', disabled: true }, { label: 'Renewal' }] }); expect(readTrail(root).back).toBeNull(); update({ items: trailOf(1) }); expect(readTrail(root).back).toBeNull();
});

it('[breadcrumb-item-content] an icon stands before the label, and the template fills the link or the text with the item, its index and whether it is the current page', () => {
  const { root } = page(`<hw-breadcrumb ${names} [items]="items" />`, { ...state, items: mixedTrail }); expect(readTrail(root).items).toEqual(shownTrails.mixed);
  const own = page(`<ng-template #content let-item let-index="index" let-current="current"><b>{{ index }} {{ item.label }}{{ current ? ' (here)' : '' }}</b></ng-template><hw-breadcrumb ${names} [items]="items" [itemTemplate]="content" />`, { ...state, items: mixedTrail }).root;
  expect(readTrail(own).items).toEqual(['link / 0 Home', shownTrails.mixed[1], '- link /services 1 Services', '- off link 2 Licences', '- text 3 Archive', 'page 4 Renewal (here)']); expect(readTrail(own).back).toBe('/services [arrow-left-01 turns sm true]Services');
});

it('[breadcrumb-on-color] the trail says that it stands on a coloured surface', () => {
  const { root, update } = page(`<hw-breadcrumb ${names} [items]="items" [onColor]="onColor" />`, { ...state, items: trailOf(3), onColor: true }); const { nav } = readTrail(root); expect([nav.className, nav.dataset['onColor'], nav.getAttribute('aria-label')]).toEqual(['hw-breadcrumb', 'true', 'Breadcrumb']);
  update({ onColor: false }); expect(nav.hasAttribute('data-on-color')).toBe(false);
});
