import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { provideHawiyah } from '@hawiyah/angular';
import { contentMarkup, requestHistory, requestHistoryMarkup } from '../../core/test/fixtures/content-markup';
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
