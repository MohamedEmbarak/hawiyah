import '@angular/compiler';
import './fixtures/texts';
import { ChangeDetectionStrategy, Component, createComponent, createEnvironmentInjector, Directive, EnvironmentInjector, inject, InjectionToken, signal } from '@angular/core';
import type { Provider } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import * as hawiyah from '@hawiyah/angular';
import { provideHawiyah } from '@hawiyah/angular';
import type { HawiyahTexts } from '@hawiyah/angular';
import { formatCalendarDate, getCalendarMonth } from '@hawiyah/core';
import { arabic, english } from '../../core/test/fixtures/common-texts';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
});
let root: HTMLElement, warnings: string[];
beforeEach(() => { warnings = missingTextWarnings(); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const library = Object.values(hawiyah).filter(value => typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)) as never[];
// A part of the page in another language: what an application writes for it, once as a component and once as a directive.
class Arabic {} Component({ selector: 'app-arabic', template: '<ng-content />', host: { lang: 'ar', dir: 'rtl' }, providers: [provideHawiyah({ texts: arabic, locale: 'ar-SA' })] })(Arabic);
class CloseWindow {} Directive({ selector: '[appCloseWindow]', providers: [provideHawiyah({ texts: { closeLabel: 'Close window' } })] })(CloseWindow);
/** An application with `providers`. Its view is checked only when it is marked, as Angular checks one by default. */
async function mount<T extends object>(template: string, providers: Provider[], state: T = {} as T) {
  class Host { constructor() { Object.assign(this, state); } }
  Component({ selector: 'app-root', changeDetection: ChangeDetectionStrategy.OnPush, imports: [...library, ReactiveFormsModule, Arabic, CloseWindow], template })(Host);
  TestBed.configureTestingModule({ providers });
  const fixture = TestBed.createComponent(Host); document.body.append(root = fixture.nativeElement); await fixture.whenStable();
  return fixture;
}
const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
const name = (selector: string) => root.querySelector(selector)?.getAttribute('aria-label');
const nothing = () => undefined;
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }];
const month = (locale: string, calendar: 'gregory' | 'islamic-umalqura' = 'gregory') => getCalendarMonth({ month: '2026-03-15', locale, calendar, fixedWeeks: true }).label;

it('[angular-provider-order] takes the text at the component, then the one for the component, then the common one', async () => {
  await mount(`<hw-dialog title="Terms" closeLabel="Back to the form" /><hw-dialog title="Terms" /><hw-dialog title="Terms" closeLabel="" /><hw-alert (dismissed)="nothing()">Saved</hw-alert>`,
    [provideHawiyah({ texts: { closeLabel: 'Close', components: { Dialog: { closeLabel: 'Close window' } } } })], { nothing });
  expect(all('dialog > header button').map(button => button.getAttribute('aria-label'))).toEqual(['Back to the form', 'Close window', 'Close window']);
  expect(name('hw-alert button')).toBe('Close');
  expect(warnings).toEqual([]);
});

it('[angular-provider-owner] reads and reports the texts of a drawer, a date field and the steps under the name the application wrote', async () => {
  const texts = signal<HawiyahTexts | undefined>({ ...english, components: { Dialog: { closeLabel: 'Close window' }, Drawer: { closeLabel: 'Close drawer' }, NavigationDrawer: { closeLabel: 'Close navigation' }, DatePicker: { closeLabel: 'Close calendar', previousLabel: 'Earlier month' }, Calendar: { previousLabel: 'Not this one' }, StepProgress: { completeLabel: 'Finished' }, Stepper: { completeLabel: 'Not this one' } } });
  const fixture = await mount(`<hw-drawer title="Filters"><hw-dialog title="Inside" /></hw-drawer>
    <hw-navigation-drawer title="Menu" navigationLabel="Main" [items]="[]"><div hwNavigationDrawerUser><hw-drawer title="Account" /></div></hw-navigation-drawer>
    <hw-date-picker label="Date" locale="en-GB" invalidMessage="Not a date" /><hw-step-progress label="Steps" [items]="options" [activeIndex]="1" getProgressLabel="{position} of {total}" />`, [provideHawiyah({ texts })], { options });
  expect(all('dialog > header button').map(button => button.getAttribute('aria-label'))).toEqual(['Close drawer', 'Close window', 'Close navigation', 'Close drawer', 'Close calendar']);
  expect(name('.hw-calendar-prev')).toBe('Earlier month'); expect(root.querySelector('[data-hw-step-status]')!.textContent).toBe('Finished');
  expect(warnings).toEqual([]);
  texts.set(undefined); await fixture.whenStable();
  const reports = warnings.map(message => message.match(/^Hawiyah: (hw-[a-z-]+) requires "(\w+)"/)!.slice(1).join('.'));
  expect(reports.filter(report => report.endsWith('.closeLabel')).sort()).toEqual(['hw-date-picker.closeLabel', 'hw-dialog.closeLabel', 'hw-drawer.closeLabel', 'hw-navigation-drawer.closeLabel']);
  expect(reports.filter(report => report.startsWith('hw-date-picker.')).sort()).toEqual(['calendarLabel', 'calendarSystemLabel', 'closeLabel', 'gregorianLabel', 'hijriLabel', 'nextLabel', 'openLabel', 'previousLabel'].map(text => `hw-date-picker.${text}`));
  expect(reports.filter(report => /^hw-(calendar|stepper)\./.test(report))).toEqual([]);
});

it('[angular-provider-owner] reads and reports the texts of the header and the footer in a page shell under the shell', async () => {
  const texts = signal<HawiyahTexts | undefined>({ ...english, components: { PortalLayout: { skipLabel: 'Skip to the service', menuLabel: 'Sections', externalLabel: 'new tab' }, PortalHeader: { skipLabel: 'Not this one', menuLabel: 'Not this one' }, PortalFooter: { externalLabel: 'Not this one' } } });
  const fixture = await mount(`<hw-portal-layout brand="Portal" navigationLabel="Main" [headerProps]="{ links: [{ label: 'Home', href: '/' }] }" [footerProps]="{ groups: [{ title: 'More', links: [{ label: 'Terms', href: '/terms', external: true }] }] }">Content</hw-portal-layout>`, [provideHawiyah({ texts })]);
  expect(all('.hw-skip-link, .hw-portal-menu-toggle, .hw-portal-footer .hw-sr-only').map(part => part.textContent!.trim())).toEqual(['Skip to the service', 'Sections', 'new tab']);
  expect(warnings).toEqual([]);
  texts.set(undefined); await fixture.whenStable();
  const reports = warnings.map(message => message.match(/^Hawiyah: (hw-[a-z-]+) requires "(\w+)"/)!.slice(1));
  for (const text of ['skipLabel', 'menuLabel', 'externalLabel']) expect(reports.find(report => report[1] === text)![0], text).toBe('hw-portal-layout');
});

it('[angular-provider-two-parts] speaks two languages in two parts of a page, and a part keeps what it does not replace', async () => {
  const parts = `<hw-pagination label="Results" [totalPages]="9" [page]="5" /><hw-date-fields label="Birth date" incompleteMessage="x" invalidMessage="x" />`;
  await mount(`<section id="first">${parts}</section><app-arabic id="second">${parts}<hw-calendar label="Calendar" value="2026-03-15" /></app-arabic><div appCloseWindow><hw-dialog title="Terms" /></div>`,
    [provideHawiyah({ texts: english, locale: 'en-GB', calendar: 'islamic-umalqura' })]);
  for (const [part, texts] of [['#first', english], ['#second', arabic]] as const) {
    expect(name(`${part} [data-hw-next]`)).toBe(texts.nextLabel);
    expect(name(`${part} [data-hw-page="5"]`)).toBe(texts.getPageLabel.replace('{page}', '5'));
    expect(all(`${part} .hw-date-fields-part .hw-label`).map(label => label.textContent)).toEqual([texts.dayLabel, texts.monthLabel, texts.yearLabel]);
  }
  expect(root.querySelector('#second .hw-calendar-heading [aria-live]')!.textContent).toBe(month('ar-SA', 'islamic-umalqura'));
  expect(name('dialog > header button')).toBe('Close window');
  expect(warnings).toEqual([]);
});

it('[angular-provider-two-parts] a route takes over what the application holds and it does not replace', () => {
  class Page {}
  Component({ selector: 'app-page', imports: library, template: `<hw-alert (dismissed)="(0)">Saved</hw-alert><hw-calendar label="Calendar" value="2026-03-15" />` })(Page);
  TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: english, locale: 'en-GB', calendar: 'islamic-umalqura' })] });
  const environmentInjector = createEnvironmentInjector([provideHawiyah({ texts: arabic })], TestBed.inject(EnvironmentInjector));
  const page = createComponent(Page, { environmentInjector }); document.body.append(root = page.location.nativeElement); page.changeDetectorRef.detectChanges();
  expect([name('hw-alert button'), root.querySelector('.hw-calendar-heading [aria-live]')!.textContent]).toEqual([arabic.closeLabel, month('en-GB', 'islamic-umalqura')]);
  page.destroy();
});

it('[angular-provider-change] a change of the texts and the language reaches everything that is open', async () => {
  const texts = signal<HawiyahTexts>(english), locale = signal('en-GB');
  const fixture = await mount(`<form>
    <hw-date-picker label="Date" invalidMessage="Not a date" value="2026-03-15" /><hw-combobox label="City" required [options]="options" emptyMessage="Nothing found" />
    <hw-multi-select label="Cities" required [options]="options" emptyMessage="Nothing found" /><hw-checkbox-group label="Days" required [options]="options" />
    <hw-toggle-group label="Views" multiple required [options]="options" /><hw-tag-input label="Tags" required />
    <hw-date-fields label="Birth date" required incompleteMessage="x" invalidMessage="x" /><hw-password-field label="Password" toggleVariant="text" />
  </form>`, [provideHawiyah({ texts, locale })], { options });
  root.querySelector<HTMLElement>('.hw-date-picker-trigger')!.click(); await fixture.whenStable();
  const dialog = root.querySelector('dialog')!, day = root.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')!;
  expect(dialog.open).toBe(true); expect(document.activeElement).toBe(day);
  const messages = () => ['hw-combobox input', 'hw-multi-select input[type=search]', 'hw-checkbox-group input', 'hw-toggle-group input[type=checkbox]', 'hw-tag-input input', 'hw-date-fields input'].map(selector => root.querySelector<HTMLInputElement>(selector)!.validationMessage);
  const shown = (locale: string) => [month(locale), formatCalendarDate('2026-03-15', { locale, calendar: 'gregory', dateStyle: 'full' })];
  const state = () => [root.querySelector('.hw-calendar-heading [aria-live]')!.textContent, root.querySelector('.hw-date-picker-value')!.textContent];
  expect(messages()).toEqual(Array(6).fill(english.requiredMessage)); expect(state()).toEqual(shown('en-GB'));
  texts.set(arabic); locale.set('ar-SA'); await fixture.whenStable();
  expect(root.querySelector('dialog')).toBe(dialog); expect(dialog.open).toBe(true); expect(document.activeElement).toBe(day);
  expect(name('dialog > header button')).toBe(arabic.closeLabel);
  expect(root.querySelector('dialog > header h2')!.textContent).toBe(arabic.calendarLabel); expect(name('.hw-calendar-grid')).toBe(arabic.calendarLabel);
  expect(all('.hw-calendar-switch label').map(label => label.textContent)).toEqual([arabic.gregorianLabel, arabic.hijriLabel]);
  expect([name('.hw-calendar-prev'), name('.hw-calendar-next')]).toEqual([arabic.previousLabel, arabic.nextLabel]);
  expect([name('.hw-password-toggle'), root.querySelector('.hw-password-toggle')!.textContent!.trim()]).toEqual([arabic.showLabel, arabic.showLabel]);
  expect(messages()).toEqual(Array(6).fill(arabic.requiredMessage)); expect(state()).toEqual(shown('ar-SA'));
  expect(warnings).toEqual([]);
});

it('[angular-provider-change] the validity of a date follows the calendar of the provider, in the input and in the form', async () => {
  const calendar = signal<'gregory' | 'islamic-umalqura'>('gregory'), date = new FormControl('1850-01-01'), fields = new FormControl('1850-01-01');
  const fixture = await mount(`<hw-date-picker label="Date" invalidMessage="x" [formControl]="date" /><hw-date-fields label="Birth date" incompleteMessage="x" invalidMessage="x" [formControl]="fields" />{{ date.status }} {{ fields.status }}`, [provideHawiyah({ texts: english, locale: 'en-GB', calendar })], { date, fields });
  expect([date.status, fields.status]).toEqual(['VALID', 'VALID']);
  calendar.set('islamic-umalqura'); await fixture.whenStable();
  expect([date.status, fields.status]).toEqual(['INVALID', 'INVALID']); expect(root.textContent).toContain('INVALID INVALID');
  expect(all('hw-date-picker .hw-error, hw-date-fields .hw-error').map(error => error.textContent)).toEqual([english.unsupportedMessage, english.unsupportedMessage]);
  calendar.set('gregory'); await fixture.whenStable();
  expect([date.status, fields.status]).toEqual(['VALID', 'VALID']);
});

it('[angular-provider-change] a form hears nothing of another language, and of another calendar only from the dates that take it', async () => {
  const texts = signal<HawiyahTexts>(english), locale = signal('en-GB'), calendar = signal<'gregory' | 'islamic-umalqura'>('gregory'), heard: string[] = [], list = () => new FormControl(['a']);
  const form = new FormGroup({ date: new FormControl('2026-03-15'), own: new FormControl('2026-03-15'), fields: new FormControl('2026-03-15'), city: new FormControl('a'), cities: list(), days: list(), views: list(), tags: list() });
  const fixture = await mount(`<form [formGroup]="form"><hw-date-picker label="Date" invalidMessage="x" formControlName="date" /><hw-date-picker label="Own" calendar="gregory" invalidMessage="x" formControlName="own" />
    <hw-date-fields label="Birth date" incompleteMessage="x" invalidMessage="x" formControlName="fields" /><hw-combobox label="City" required [options]="options" emptyMessage="x" formControlName="city" />
    <hw-multi-select label="Cities" required [options]="options" emptyMessage="x" formControlName="cities" /><hw-checkbox-group label="Days" required [options]="options" formControlName="days" />
    <hw-toggle-group label="Views" multiple required [options]="options" formControlName="views" /><hw-tag-input label="Tags" required formControlName="tags" /></form>`, [provideHawiyah({ texts, locale, calendar })], { form, options });
  for (const [name, control] of Object.entries(form.controls)) (control as FormControl<unknown>).valueChanges.subscribe(() => heard.push(name));
  texts.set(arabic); locale.set('ar-SA'); await fixture.whenStable(); await new Promise(done => setTimeout(done));
  expect(name('.hw-date-picker-trigger')).toBe(arabic.openLabel); expect({ heard, dirty: form.dirty, touched: form.touched }).toEqual({ heard: [], dirty: false, touched: false });
  calendar.set('islamic-umalqura'); await fixture.whenStable(); await new Promise(done => setTimeout(done)); expect(heard).toEqual(['date', 'fields']);
});

it('[angular-provider-missing] reports a text that is missing everywhere once, with the provider, and renders nothing for it', async () => {
  const texts = { emptyMessage: 'From the file', title: 'From the file' } as HawiyahTexts;
  await mount(`<hw-dialog title="Terms" /><hw-dialog title="Terms" /><hw-data-table caption="Requests" [columns]="[]" [rows]="[]" emptyMessage="" />`, [provideHawiyah({ texts, locale: 'en' })]);
  expect(all('dialog header button').map(button => button.hasAttribute('aria-label'))).toEqual([false, false]);
  expect(root.textContent).not.toContain('From the file');
  expect(warnings).toEqual([
    'Hawiyah: hw-dialog requires "closeLabel". Hawiyah ships no built-in strings, so the application supplies this text, at the component or once in provideHawiyah; nothing is rendered in its place.',
    'Hawiyah: hw-data-table requires "emptyMessage". Hawiyah ships no built-in strings, so the application supplies this text; nothing is rendered in its place.',
  ]);
});

it('[angular-provider-template] fills a string with names in braces, at the component and in the provider', async () => {
  await mount(`<hw-tag-input label="Tags" [value]="['Jeddah']" /><hw-tag-input label="Tags" [value]="['Abha']" getRemoveLabel="Delete {tag}" />
    <hw-applied-filters label="Filters" [items]="[{ id: 'city', label: 'Riyadh' }]" (removed)="nothing()" />
    <hw-file-upload-list label="Files" [files]="[{ id: '1', name: 'plan.pdf', status: 'error' }]" (removed)="nothing()" (retried)="nothing()" />
    <hw-notification-list label="News" emptyMessage="x" [items]="[{ id: '1', title: 'Riyadh' }]" (markedRead)="nothing()" (dismissed)="nothing()" />
    <hw-toast-region label="Messages" [messages]="[{ id: '1', message: 'Saved' }, { id: '2', title: 'Sent', message: 'Request 12' }]" (dismissed)="nothing()" />
    <hw-tree-view label="Units" emptyMessage="None" [items]="[{ id: 'hr', label: 'People', children: [{ id: 'pay', label: 'Pay' }] }]" />
    <hw-summary-list [items]="[{ id: 'name', term: 'full name', value: 'Sara', actions: [{ id: 'change', label: 'Change' }] }]" (action)="nothing()" />
    <hw-rating label="Rating" [max]="5" /><hw-step-progress label="Steps" [items]="options" [activeIndex]="0" getProgressLabel="Step {position} of {total}" getNextLabel="Next: {label}" />
    <hw-range-slider label="Price" lowerLabel="From" upperLabel="To" [value]="[10, 20]" [formatValue]="riyals" getRangeLabel="{lower} to {upper}" /><hw-pagination label="Results" [totalPages]="3" />`,
    [provideHawiyah({ texts: { ...english, getPageLabel: page => page === 1 ? 'First page' : `Page ${page.toFixed()}` } })], { nothing, options, riyals: (value: number) => `${value} SAR` });
  expect(all('hw-tag-input button').map(button => button.getAttribute('aria-label'))).toEqual(['Remove Jeddah', 'Delete Abha']);
  expect(name('hw-applied-filters button')).toBe('Remove Riyadh');
  expect([name('[data-hw-retry]'), name('hw-file-upload-list [data-hw-remove]')]).toEqual(['Try plan.pdf again', 'Remove plan.pdf']);
  expect(all('hw-notification-list button').map(button => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['Mark Riyadh as read', 'Dismiss Riyadh']);
  expect(all('hw-toast-region button').map(button => button.getAttribute('aria-label'))).toEqual(['Dismiss Saved', 'Dismiss Sent']);
  expect(name('.hw-tree-toggle')).toBe('Expand People');
  expect(all('hw-summary-list button, hw-summary-list a').map(action => action.getAttribute('aria-label'))).toEqual(['Change full name: Sara']);
  expect(all('hw-rating label').map(label => label.querySelector('.hw-sr-only')!.textContent).slice(0, 2)).toEqual(['1 of 5', '2 of 5']);
  expect([root.querySelector('.hw-stepper-position')!.textContent, root.querySelector('.hw-stepper-next')!.textContent]).toEqual(['Step 1 of 2', 'Next: Second']);
  expect(root.querySelector('.hw-range-slider-value')!.textContent).toBe('10 SAR to 20 SAR');
  expect(all('[data-hw-page]').map(button => button.getAttribute('aria-label'))).toEqual(['First page', 'Page 2', 'Page 3']);
  expect(warnings).toEqual([]);
});

it('[angular-provider-unknown-name] leaves a name that the text does not have as it is written and reports it once', async () => {
  await mount(`<hw-pagination label="Results" [totalPages]="3" />`, [provideHawiyah({ texts: { ...english, getPageLabel: 'Page {page} of {pages}' } })]);
  expect(name('[data-hw-page="2"]')).toBe('Page 2 of {pages}');
  expect(warnings).toEqual(['Hawiyah: hw-pagination has no value for {pages} in "getPageLabel", so it stays as written. The names of this text are {page}.']);
});

it('[angular-provider-parts] adds no part to a component, because only a text at the component does that', async () => {
  const texts = { ...english, copyLabel: 'Copy', getSortLabel: 'Sort by {label}', getSelectedMessage: '{count} selected', getNextLabel: 'Next: {label}', getRangeLabel: '{lower} to {upper}' };
  await mount(`<hw-confirmation-panel title="Sent" referenceLabel="Number" reference="HW-12" /><hw-data-table caption="Requests" emptyMessage="x" [columns]="[{ key: 'name', label: 'Name', sortable: true }]" [rows]="[{ name: 'a' }]" />
    <hw-file-dropzone label="Files" /><hw-multi-select label="Cities" [options]="options" emptyMessage="x" /><hw-step-progress label="Steps" [items]="options" [activeIndex]="0" getProgressLabel="Step {position} of {total}" />
    <hw-range-slider label="Price" lowerLabel="From" upperLabel="To" /><hw-chip>Riyadh</hw-chip>`, [provideHawiyah({ texts, locale: 'en' })], { options });
  expect(root.querySelector('.hw-copy, .hw-multi-select-selected, hw-file-dropzone [role=status], .hw-stepper-next, .hw-range-slider-value, hw-chip button')).toBeNull();
  expect(root.querySelector('th button')!.hasAttribute('aria-label')).toBe(false);
  expect(warnings).toEqual([]);
});

it('[angular-provider-locale] gives the language and the calendar to every component that has them, and one at the component comes first', async () => {
  const calendar = signal<'gregory' | 'islamic-umalqura'>('islamic-umalqura');
  const fixture = await mount(`<hw-data-table caption="Names" emptyMessage="x" [columns]="[{ key: 'name', label: 'Name' }]" [rows]="[{ name: 'ز' }, { name: 'أ' }, { name: 'ب' }]" sortKey="name" />
    <hw-calendar label="One" value="2026-03-15" /><hw-calendar label="Two" value="2026-03-15" calendar="gregory" locale="en-GB" /><hw-calendar id="early" label="Three" value="1900-01-01" />
    <hw-date-picker label="Date" invalidMessage="x" value="2026-03-15" /><hw-date-picker label="Date" invalidMessage="x" calendar="gregory" />`, [provideHawiyah({ texts: english, locale: 'ar-SA', calendar })]);
  expect(all('tbody td').slice(0, 3).map(cell => cell.textContent)).toEqual(['أ', 'ب', 'ز']);
  expect(all('.hw-calendar-heading [aria-live]').slice(0, 2).map(heading => heading.textContent)).toEqual([month('ar-SA', 'islamic-umalqura'), month('en-GB')]);
  const systems = () => all('.hw-calendar-switch').map(group => group.dataset['calendar']);
  expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  const early = () => root.querySelector('#early [role="status"]')!.textContent!.trim(); expect(early()).toBe(english.unsupportedMessage);
  // The day that has the focus keeps it, although the other calendar shows it in another row.
  const day = (system: 'gregory' | 'islamic-umalqura', date = '2026-03-15') => formatCalendarDate(date, { locale: 'ar-SA', calendar: system, dateStyle: 'full' }), focused = () => document.activeElement!.getAttribute('aria-label');
  const focus = (label: string, part = '') => all(`${part} .hw-calendar-day`).find(button => button.getAttribute('aria-label') === label)!.focus();
  focus(day('islamic-umalqura'));
  calendar.set('gregory'); await fixture.whenStable(); expect(systems()).toEqual(['gregory', 'gregory']); expect(early()).toBe(''); expect(focused()).toBe(day('gregory'));
  // So does a day that is not in the month of the value there: the other calendar shows the month of that day.
  for (const part of ['.hw-calendar', '.hw-date-picker']) { focus(day('gregory', '2026-03-31'), part); calendar.set('islamic-umalqura'); await fixture.whenStable(); expect(focused(), part).toBe(day('islamic-umalqura', '2026-03-31')); calendar.set('gregory'); await fixture.whenStable(); }
  // The reader's own choice stays when the provider changes.
  root.querySelector<HTMLElement>('.hw-calendar-switch input[value="islamic-umalqura"]')!.click(); await fixture.whenStable(); expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  calendar.set('islamic-umalqura'); await fixture.whenStable(); calendar.set('gregory'); await fixture.whenStable(); expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  expect(warnings).toEqual([]);
});

it('[angular-provider-alone] needs no text at the component for what the provider holds, and a function of options may inject', async () => {
  const LANGUAGE = new InjectionToken<string>('language');
  await mount(`<hw-portal-layout brand="Portal" navigationLabel="Main" [footerProps]="{ groups: [{ title: 'More', links: [{ label: 'Terms', href: '/terms', external: true }] }] }">Content</hw-portal-layout>
    <hw-tabs label="Parts"><hw-tab value="a" label="A">A</hw-tab></hw-tabs><hw-combobox label="City" [options]="options" emptyMessage="x" /><hw-calendar label="c" calendar="islamic-umalqura" />`,
    [{ provide: LANGUAGE, useValue: 'en' }, provideHawiyah(() => ({ texts: english, locale: inject(LANGUAGE) }))], { options });
  expect(root.querySelector('.hw-skip-link')!.textContent).toBe('Skip to content');
  expect(root.querySelector('.hw-portal-footer .hw-sr-only')!.textContent!.trim()).toBe('opens in a new window');
  expect(name('.hw-calendar-info-icon')).toBe('Supported dates');
  expect(warnings).toEqual([]);
});

it('[angular-provider-names] a component has the key of the same component in React and Vue', () => {
  const read = (file: string) => readFileSync(resolve(import.meta.dirname, '../../..', file), 'utf8'), surface = read('tests/public-surface.txt');
  const selectors = readdirSync(resolve(import.meta.dirname, '../src')).flatMap(file => [...read(`packages/angular/src/${file}`).matchAll(/new HwTexts\((?:[^']*\?\? )?'hw-([a-z-]+)'\)/g)].map(match => match[1]!));
  expect(selectors.length).toBeGreaterThan(55);
  const keys = selectors.map(selector => selector.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase()));
  for (const adapter of ['react', 'vue']) { const names = new Set(surface.split(/^@hawiyah\//m).find(part => part.startsWith(`${adapter}\n`))!.split(/\s+/)); expect(keys.filter(key => !names.has(key)), adapter).toEqual([]); }
});
