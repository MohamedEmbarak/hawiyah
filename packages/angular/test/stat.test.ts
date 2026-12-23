// @vitest-environment jsdom
import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { contentMarkup, openRequests, statMarkup } from '../../core/test/fixtures/content-markup';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
/** What stands inside the host. The stylesheet hides a region that is empty. */
const inside = (element: Element) => [...element.childNodes].map(contentMarkup).join('').replace(/<(\w+)[^>]* class="hw-stat-(?:label-end|unit|trend|chart|actions)"[^>]*><\/\1>/gu, '');
const stat = (template: string, state: object = {}) => { const view = page(template, state); return { ...view, host: view.root.querySelector('hw-stat')! }; };
const full = `<hw-stat [label]="it.label" [icon]="it.icon" [value]="it.value" [unit]="it.unit" [description]="it.description" [trend]="it.trend" [trendDirection]="it.trendDirection" [trendLabel]="it.trendLabel" [trendTone]="it.trendTone" [chartLabel]="it.chartLabel" [chartPlacement]="it.chartPlacement"><p>Updated today</p><button hwStatLabelEnd>What counts?</button><b hwStatChart>chart</b><a hwStatActions href="/requests">All requests</a></hw-stat>`;

it('[STAT-03] every part stands in its place: icon, label, help, value with its unit, description, trend with its direction in words, chart, own content, action', () => {
  const { host } = stat(full, { it: openRequests }); expect(inside(host)).toBe(statMarkup.full); expect(host.querySelector('.hw-stat-value')!.textContent).toBe('1,240 requests');
  const rich = stat(`<hw-stat label="Fees" value="90" unitPlacement="start" trendDirection="none" trendLabel="Change:" [chartLabel]="name"><i hwStatUnit class="hw-riyal" aria-hidden="true"></i><ng-container ngProjectAs="[hwStatTrend]"><b>3%</b> less than in May</ng-container><b hwStatChart>chart</b></hw-stat>`, { name: openRequests.chartLabel });
  expect(inside(rich.host)).toBe(statMarkup.start);
});
it('[STAT-04] a part without content is not there, also when its texts are given', () => {
  const { host } = stat('<hw-stat label="Fees" [value]="90" trendDirection="up" trendLabel="Up:" chartLabel="Fees" chartPlacement="bottom" unitPlacement="start" />');
  expect(inside(host)).toBe('<span class="hw-stat-label">Fees</span><strong class="hw-stat-value">90</strong>'); expect(host.querySelector('[role], [aria-label]')).toBeNull();
});
it('[STAT-05] an arrow without its words and a chart without a name are reported once each', () => {
  const warnings = missingTextWarnings(), template = '<hw-stat label="Fees" value="90" trend="12%" trendDirection="down" trendTone="success"><b hwStatChart>chart</b></hw-stat>';
  expect(inside(stat(template).host)).toBe('<span class="hw-stat-label">Fees</span><strong class="hw-stat-value">90</strong><span class="hw-stat-trend" data-direction="down" data-tone="success"><span aria-hidden="true" class="hw-icon" data-icon="arrow-down-02"></span>12%</span><div class="hw-stat-chart"><b>chart</b></div>');
  stat(template); expect(warnings).toEqual([expect.stringContaining('hw-stat requires "trendLabel" when trendDirection is "down"'), expect.stringContaining('hw-stat requires "chartLabel" when a chart is given')]);
});
it('[STAT-07] projected content may come and go: the unit, the trend and the chart take their space, arrow, words and name with them', () => {
  const view = stat('<hw-stat label="Fees" [unitPlacement]="side" trendDirection="up" trendLabel="Up:" chartLabel="Fees by month"><bdi hwStatValue>90</bdi>@if (filled) {<i hwStatUnit>SAR</i>}@if (filled) {<b hwStatTrend>12%</b>}@if (filled) {<b hwStatChart>chart</b>}</hw-stat>', { filled: false, side: 'end' }), { host } = view;
  const bare = '<span class="hw-stat-label">Fees</span><strong class="hw-stat-value"><bdi>90</bdi></strong>', unit = '<span class="hw-stat-unit"><i>SAR</i></span>';
  const parts = '<span class="hw-stat-trend" data-direction="up"><span aria-hidden="true" class="hw-icon" data-icon="arrow-up-02"></span><span class="hw-sr-only">Up: </span><b>12%</b></span><div aria-label="Fees by month" class="hw-stat-chart" role="img"><b>chart</b></div>';
  expect(inside(host)).toBe(bare); view.update({ filled: true }); expect(inside(host)).toBe(bare.replace('</strong>', ` ${unit}</strong>`) + parts);
  view.update({ side: 'start' }); expect(inside(host)).toBe(bare.replace('<bdi>', `${unit} <bdi>`) + parts); view.update({ filled: false }); expect(inside(host)).toBe(bare);
});
