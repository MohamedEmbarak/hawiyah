import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { placeText, stepProgressCases, stepTexts } from '../../core/test/fixtures/stepper';
import { attributesOf, markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const items = [{ value: 'details', label: 'Details' }, { value: 'documents', label: 'Documents' }, { value: 'review', label: 'Review' }, { value: 'send', label: 'Send' }];
const place = (position: number, total: number) => `Step ${position} of ${total}`;
const following = (item: { label: string }) => `Next: ${item.label}`;
const state = { items, place, following };
const unnamed = 'completeLabel="Complete" upcomingLabel="Not started" [getProgressLabel]="place" [getNextLabel]="following" [items]="items"';
const texts = `label="Application progress" ${unnamed}`;
const list = '<ol class="hw-stepper" aria-label="Application progress"><li class="hw-step" data-state="complete"><span>Details</span><span class="hw-sr-only" data-hw-step-status=""> Complete</span></li><li class="hw-step" data-state="current" aria-current="step"><span>Documents</span></li>'
  + '<li class="hw-step" data-state="upcoming"><span>Review</span><span class="hw-sr-only" data-hw-step-status=""> Not started</span></li><li class="hw-step" data-state="upcoming"><span>Send</span><span class="hw-sr-only" data-hw-step-status=""> Not started</span></li></ol>';
const group = '<div class="hw-stepper-mobile" role="group" aria-label="Application progress"><span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%;">2/4</span>'
  + '<div class="hw-stepper-summary"><p class="hw-stepper-position">Step 2 of 4</p><strong>Documents</strong><p class="hw-stepper-next">Next: Review</p></div></div>';
/** The radial view: ring share, ring text and the lines of the summary. */
const radial = (root: Element) => { const ring = root.querySelector<HTMLElement>('.hw-stepper-ring')!; return [ring.style.getPropertyValue('--hw-step-progress'), ring.textContent, ...[...root.querySelector('.hw-stepper-summary')!.children].map(line => line.textContent)]; };

stepProgressCases(async ({ items: steps = [], listens, describedby, ...props }) => {
  const chosen: string[] = [];
  const { root, fixture, update } = page(`<hw-step-progress label="${stepTexts.label}" completeLabel="${stepTexts.completeLabel}" upcomingLabel="${stepTexts.upcomingLabel}" [items]="items" [current]="current" [activeIndex]="activeIndex" [errorLabel]="errorLabel" [formatValue]="formatValue" [getProgressLabel]="getProgressLabel" [getPreviousLabel]="getPreviousLabel" [getNextLabel]="getNextLabel"${describedby ? ` aria-describedby="${describedby}"` : ''}${listens ? ' (stepSelected)="chosen.push($event)"' : ''} />`,
    { items: steps, current: undefined as string | undefined, activeIndex: undefined as number | undefined, errorLabel: '', formatValue: undefined, getProgressLabel: placeText, getPreviousLabel: undefined, getNextLabel: undefined, ...props, chosen });
  return { root: root.querySelector('hw-step-progress')!, chosen, act: async run => { run(); fixture.detectChanges(); }, go: async current => update({ current }) };
});

it('[sp-markup] the host is the root: it holds the Stepper list and the radial view of the same steps, both with the same name', () => {
  const { root } = page(`<hw-step-progress ${texts} current="documents" />`, state); const host = root.querySelector('hw-step-progress')!;
  expect([host.className, host.getAttribute('data-display'), host.getAttribute('data-tone')]).toEqual(['hw-stepper-responsive', 'responsive', 'primary']);
  expect([...host.children].map(child => child.localName)).toEqual(['hw-stepper', 'div']);
  expect(markup(host.querySelector('ol')!)).toBe(markup(list)); expect(markup(host.lastElementChild!)).toBe(markup(group));
});

it('[sp-root] keeps class and id on the host and adds no id and no tab stop', () => {
  const { root } = page(`<hw-step-progress class="own" id="progress" ${texts} current="documents" display="radial" tone="neutral" />`, state); const host = root.querySelector<HTMLElement>('hw-step-progress')!;
  expect([[...host.classList].sort(), host.id, host.dataset['display'], host.dataset['tone']]).toEqual([['hw-stepper-responsive', 'own'], 'progress', 'radial', 'neutral']);
  expect(host.querySelector('[id], a, button, [tabindex]')).toBeNull();
});

it('[sp-state] the ring, the position and the next step follow the current step, from not started to complete', () => {
  const { root, update } = page(`<hw-step-progress ${texts} [current]="current" [activeIndex]="activeIndex" />`, { ...state, current: undefined as string | undefined, activeIndex: undefined as number | undefined });
  expect(radial(root)).toEqual(['0%', '0/4', 'Step 0 of 4', 'Next: Details']); expect(root.querySelector('[aria-current]')).toBeNull();
  update({ current: 'details' }); expect(radial(root)).toEqual(['25%', '1/4', 'Step 1 of 4', 'Details', 'Next: Documents']);
  update({ activeIndex: 3 }); expect(radial(root)).toEqual(['100%', '4/4', 'Step 4 of 4', 'Send']);
  expect(root.querySelector('[aria-current]')!.textContent).toBe('Send');
  update({ activeIndex: 4 }); expect(radial(root)).toEqual(['100%', '4/4', 'Step 4 of 4']); expect(root.querySelectorAll('[data-state=complete]')).toHaveLength(4);
});

it('[sp-status] with explicit statuses and no current step, both views agree: no step is current and the next one is the first open step', () => {
  const { root } = page(`<hw-step-progress ${texts} />`, { ...state, items: items.map((item, index) => ({ ...item, status: index < 2 ? 'complete' as const : 'upcoming' as const })) });
  expect(root.querySelector('[aria-current]')).toBeNull(); expect(radial(root)).toEqual(['50%', '2/4', 'Step 2 of 4', 'Next: Review']);
});

it('[sp-format] formatValue prints the numbers of the ring; without getNextLabel no next line is rendered', () => {
  const { root } = page(`<hw-step-progress label="Progress" completeLabel="Complete" upcomingLabel="Not started" [getProgressLabel]="place" [formatValue]="print" [items]="items" current="documents" />`, { ...state, print: (value: number) => `#${value}` });
  expect(radial(root)).toEqual(['50%', '#2/#4', 'Step 2 of 4', 'Documents']);
});

it('[sp-name] an aria-label or aria-labelledby written on the host names both views and does not stay on the host', () => {
  const { root } = page(`<hw-step-progress ${unnamed} aria-label="Own" /><hw-step-progress ${unnamed} aria-labelledby="heading" />`, state);
  const names = [...root.querySelectorAll('hw-step-progress')].map(host => [host, host.querySelector('hw-stepper')!, host.querySelector('ol')!, host.querySelector('[role=group]')!].map(element => attributesOf(element)['aria-label'] ?? attributesOf(element)['aria-labelledby']));
  expect(names).toEqual([[undefined, undefined, 'Own', 'Own'], [undefined, undefined, 'heading', 'heading']]);
});

it('[sp-missing-text] a missing text renders nothing in its place and warns once, under the name of this component and not of the Stepper inside it', () => {
  const warnings = missingTextWarnings();
  const { root, update } = page(`<hw-step-progress [items]="items" [current]="current" />`, { items, current: 'documents' }); update({ current: 'review' });
  expect(root.querySelector('[aria-label], .hw-sr-only, p')).toBeNull(); expect(radial(root)).toEqual(['75%', '3/4', 'Review']);
  expect(warnings.map(message => /^Hawiyah: ([\w-]+ requires "\w+")/.exec(message)?.[1]).sort()).toEqual(['completeLabel', 'getProgressLabel', 'label', 'upcomingLabel'].map(name => `hw-step-progress requires "${name}"`));
});

it('[sp-rtl] Arabic texts are printed as given and no direction is set', () => {
  const { root } = page(`<div dir="rtl"><hw-step-progress label="تقدم الطلب" completeLabel="مكتملة" upcomingLabel="لم تبدأ" [getProgressLabel]="place" [getNextLabel]="following" [items]="items" current="a" /></div>`, { items: [{ value: 'a', label: 'البيانات' }, { value: 'b', label: 'المراجعة' }], place: (position: number, total: number) => `الخطوة ${position} من ${total}`, following: (item: { label: string }) => `التالي: ${item.label}` });
  expect(radial(root)).toEqual(['50%', '1/2', 'الخطوة 1 من 2', 'البيانات', 'التالي: المراجعة']); expect(root.querySelector('[role=group]')!.getAttribute('aria-label')).toBe('تقدم الطلب'); expect(root.querySelector('hw-step-progress')!.hasAttribute('dir') || !!root.querySelector('hw-step-progress [dir]')).toBe(false);
});
