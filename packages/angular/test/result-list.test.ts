import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { contentMarkup, searchResults, searchResultsMarkup, searchSections } from '../../core/test/fixtures/content-markup';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const { items, label, query } = searchResults, state = { items, label, query, sections: searchSections };
const list = (root: ParentNode) => root.querySelector('hw-result-list')!.firstElementChild!;

it('[RESULT-01] each entry is a heading with its link, a description and its details in one list; a document has an icon, another entry its picture', () => {
  expect(contentMarkup(list(page('<hw-result-list [label]="label" [items]="items" />', state).root))).toBe(searchResultsMarkup.list);
});

it('[RESULT-02] sections have their own headings and lists, the titles of the entries stand one level below, and an empty section is left out', () => {
  const { root } = page('<hw-result-list [label]="label" [query]="query" [sections]="sections" />', state), generated = /id="([^"]+)-section-1"/.exec(root.innerHTML)![1]!;
  // The generated id stands for that of the root in the other adapters.
  expect(contentMarkup(list(root)).replaceAll(generated, 'found')).toBe(searchResultsMarkup.sections.replace(' id="found"', ''));
  expect(list(page('<hw-result-list [sections]="sections" />', state).root).hasAttribute('role')).toBe(false);
});

it('[RESULT-03] every place of every word is marked in a title and a description', () => {
  const words = (query: string, items: unknown = state.items) => [...page('<hw-result-list label="Results" [query]="query" [items]="items" />', { query, items }).root.querySelectorAll('mark')].map(mark => mark.textContent);
  expect(words('  الرخصة  اصدار ', [{ id: 'a', title: 'إصدار رخصة', description: 'مدة إصدار الرخصة' }])).toEqual(['إصدار', 'إصدار', 'الرخصة']); expect(document.querySelector('.hw-result-description')!.textContent).toBe('مدة إصدار الرخصة');
  for (const empty of ['', '  ']) expect(words(empty)).toEqual([]);
});

it('[RESULT-04] the application adds content after the description, and buttons below the details', () => {
  const { root } = page('<ng-template #line let-item let-index="index"><i>{{ index }} {{ item.id }}</i></ng-template><ng-template #start let-item>@if (item.href) {<a [href]="item.href + \'/start\'">Start {{ item.id }}</a>}</ng-template><hw-result-list [label]="label" [items]="items" [itemTemplate]="line" [actionsTemplate]="start" />', state);
  const [first, second] = [...root.querySelectorAll('.hw-result-body')];
  expect([...first!.children].map(part => part.className || part.localName)).toEqual(['hw-result-title', 'hw-result-description', 'i', 'hw-result-metadata', 'hw-result-actions']);
  expect(first!.querySelector('i')!.textContent).toBe('0 renew'); expect(first!.lastElementChild!.textContent).toBe('Start renew'); expect(first!.querySelector('.hw-result-actions a')!.getAttribute('href')).toBe('/renew/start');
  // The sheet hides a row without buttons.
  expect(second!.querySelector('.hw-result-actions')!.matches(':empty')).toBe(true);
});

it('[RESULT-05] the compact form prints the title and the details only', () => {
  const { root } = page('<hw-result-list [label]="label" [items]="items" variant="compact" />', state), [first, second] = [...root.querySelectorAll('.hw-result')];
  expect(list(root).getAttribute('data-variant')).toBe('compact'); expect([...first!.querySelector('.hw-result-body')!.children].map(part => part.className)).toEqual(['hw-result-title', 'hw-result-metadata']);
  expect([first!.childElementCount, second!.childElementCount]).toEqual([1, 1]);
});

it('[RESULT-06] the list has a name: its label, or that of a heading of the page; a missing one is reported once', () => {
  const { root } = page('<hw-result-list aria-labelledby="results" [items]="items" />', state); expect(list(root).getAttribute('aria-labelledby')).toBe('results'); expect(root.querySelector('hw-result-list')!.hasAttribute('aria-labelledby')).toBe(false);
  const warnings = missingTextWarnings(); expect(list(page('<hw-result-list [items]="items" />', state).root).hasAttribute('aria-label')).toBe(false); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('requires "label"');
});
