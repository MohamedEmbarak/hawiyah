import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { contentMarkup, indicatorMarkup } from '../../core/test/fixtures/content-markup';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const markup = (template: string, state = {}) => contentMarkup(page(template, state).root.querySelector('hw-indicator')!);

it('[INDICATOR-04] a count or a dot stands on the corner of the element, with its meaning in words after it', () => {
  expect(markup('<hw-indicator [count]="3" anchor="circle" label="3 open requests"><b>SA</b></hw-indicator>')).toBe(indicatorMarkup.count); expect(markup('<hw-indicator dot tone="success" placement="bottom-start" label="Online"><b>SA</b></hw-indicator>')).toBe(indicatorMarkup.dot);
  expect(markup('<hw-indicator [count]="3"><b>SA</b></hw-indicator>')).toBe(indicatorMarkup.silent); expect(markup('<hw-indicator [count]="0" label="0 open requests"><b>SA</b></hw-indicator>')).toBe(indicatorMarkup.nothing);
});

it('[INDICATOR-05] alone in a line the number is read as it stands, or its words in its place, and nothing to tell writes nothing', () => {
  expect(markup('<hw-indicator [count]="12" />')).toBe(indicatorMarkup.alone); expect(markup('<hw-indicator [count]="12" tone="neutral" label="12 open requests" />')).toBe(indicatorMarkup.aloneWords);
  expect(markup('<hw-indicator [count]="0" label="No open requests" />')).toBe(indicatorMarkup.empty); expect(markup('<hw-indicator [count]="0" />')).toBe(indicatorMarkup.empty);
});

it('[INDICATOR-05] the element inside may come and go: the mark is in the line without it', () => {
  const view = page('<hw-indicator [count]="count" label="3 open requests" anchor="circle">@if (person) {<b>SA</b>}</hw-indicator>', { count: 3, person: true }), host = view.root.querySelector('hw-indicator')!;
  expect(contentMarkup(host)).toBe(indicatorMarkup.count); view.update({ person: false }); expect([host.hasAttribute('data-inline'), host.hasAttribute('data-placement'), host.hasAttribute('data-anchor')]).toEqual([true, false, false]);
  view.update({ person: true, count: 0 }); expect([host.hasAttribute('data-inline'), host.textContent]).toEqual([false, 'SA']); view.update({ count: 3 }); expect(contentMarkup(host)).toBe(indicatorMarkup.count);
});

it('[INDICATOR-06] a dot without words is reported, but not on a button, whose name says it', () => {
  page('<hw-indicator dot><button aria-label="Messages, 3 new"></button></hw-indicator>', {});
  const warnings = missingTextWarnings(); page('<hw-indicator dot><b>SA</b></hw-indicator>', {}); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('hw-indicator requires "label"');
});
