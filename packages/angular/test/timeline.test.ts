import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { provideHawiyah } from '@hawiyah/angular';
import { contentMarkup, requestHandling, requestHandlingMarkup, requestHistory, requestHistoryMarkup } from '../../core/test/fixtures/content-markup';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const { items } = requestHistory;

it('[TIMELINE-04] the state of a complete and an upcoming item is a hidden text in its heading; aria-current says the current one', () => {
  const { root } = page(`<hw-timeline label="Request history" completeLabel="Complete" upcomingLabel="Not started" [items]="items" />`, { items });
  expect(contentMarkup(root.querySelector('ol')!)).toBe(requestHistoryMarkup);
});

it('[TIMELINE-05] without the texts nothing is printed and one warning names each; an item without a status needs none', () => {
  const warnings = missingTextWarnings();
  page(`<hw-timeline label="Request history" [items]="[{ id: 'a', title: 'Sent' }, { id: 'b', title: 'Read', status: 'current' }]" />`); expect(warnings).toEqual([]);
  const { root } = page(`<hw-timeline label="Request history" [items]="items" />`, { items: [...items, { id: 'second', title: 'Paid', status: 'complete' }] });
  expect(root.querySelector('[data-hw-timeline-status]')).toBeNull(); expect(root.querySelector('h3')!.textContent).toBe('Received');
  expect(warnings).toHaveLength(2); expect(warnings[0]).toContain('"completeLabel"'); expect(warnings[1]).toContain('"upcomingLabel"');
});

it('[TIMELINE-06] the root says that it is a list and reads the texts of the provider', () => {
  TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: { completeLabel: 'Done', upcomingLabel: 'Later' } })] });
  const { root } = page(`<hw-timeline id="history" class="own" label="Request history" [items]="items" />`, { items }), host = root.querySelector('hw-timeline')!;
  expect([host.id, host.className, root.querySelector('ol')!.getAttribute('role')]).toEqual(['history', 'own', 'list']);
  expect([...root.querySelectorAll('h3')].map(title => title.textContent)).toEqual(['Received Done', 'In review', 'Decision Later']);
});

it('[TIMELINE-09] an entry shows its icon, the word of its tone as a badge and the office before the date; a word without a tone is hidden and replaces the general one', () => {
  const { root } = page(`<hw-timeline size="sm" label="Handling of the request" completeLabel="Complete" upcomingLabel="Not started" [items]="items" />`, { items: requestHandling.items }), list = root.querySelector('ol')!;
  expect(contentMarkup(list)).toBe(requestHandlingMarkup); expect(list.querySelector('li')!.textContent).toBe('Returned Papers missingLicensing office 29 October 2026Add the lease.');
});

it('[TIMELINE-10] a tone that says something needs a word, and without it the general text stays; neutral and primary need none', () => {
  const warnings = missingTextWarnings(), entry = (tone: string) => ({ id: tone, title: tone, tone, status: 'complete' }), template = `<hw-timeline label="History" completeLabel="Complete" upcomingLabel="Not started" [items]="items" />`;
  page(template, { items: [entry('neutral'), entry('primary')] }); expect(warnings).toEqual([]);
  const { root } = page(template, { items: [entry('success'), entry('warning'), entry('danger'), entry('info'), { ...entry('info'), id: 'again' }] });
  expect([...root.querySelectorAll('h3')].map(title => title.textContent)).toEqual(['success Complete', 'warning Complete', 'danger Complete', 'info Complete', 'info Complete']); expect(root.querySelector('.hw-badge')).toBeNull();
  expect(warnings).toEqual(['success', 'warning', 'danger', 'info'].map(tone => expect.stringContaining(`hw-timeline requires "statusLabel" when an item has the tone "${tone}"`)));
});

it('[TIMELINE-11] without an icon only an entry with a tone has a marker of its own, and the size is written when it is given', () => {
  const { root, update } = page(`<hw-timeline [size]="size" label="History" [items]="items" />`, { size: undefined as string | undefined, items: [{ id: 'a', title: 'Sent' }, { id: 'b', title: 'Returned', tone: 'danger', statusLabel: 'Papers missing' }] as object[] }), list = root.querySelector('ol')!;
  expect([...list.children].map(item => item.firstElementChild!.className)).toEqual(['', 'hw-timeline-marker']); expect([list.hasAttribute('data-size'), list.hasAttribute('data-markers')]).toEqual([false, false]);
  update({ size: 'md', items: [{ id: 'a', title: 'Sent', icon: 'upload-01' }] }); expect(list.dataset).toMatchObject({ size: 'md', markers: 'icon' });
});

it('[TIMELINE-12] bylineTemplate prints the byline of every item, before its date', () => {
  const { root } = page(`<ng-template #person let-item let-index="index"><b>{{ index }} {{ item.byline }}</b></ng-template><hw-timeline label="History" [items]="[{ id: 'a', title: 'Sent', byline: 'Sara', dateLabel: 'Today' }, { id: 'b', title: 'Read', byline: 'Fahad' }]" [bylineTemplate]="person" />`);
  expect([...root.querySelectorAll('li')].map(item => contentMarkup(item).split('</h3>')[1])).toEqual(['<span class="hw-timeline-byline"><b>0 Sara</b></span> <time>Today</time></li>', '<span class="hw-timeline-byline"><b>1 Fahad</b></span></li>']);
});
