// Every component with the common texts that it shows, below a provider whose text for the component is not the common one.
// The first look has to find exactly these texts, all from `components`; the second look, after a change of the provider,
// the new common ones in the same places and the focus where it was. A new component gets a row in each adapter.
// The visible text of an action is part of its name, so its row uses the name of the text for it.
import '@angular/compiler';
import './fixtures/texts';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import * as hawiyah from '@hawiyah/angular';
import { provideHawiyah } from '@hawiyah/angular';
import { english } from '../../core/test/fixtures/common-texts';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
});
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const library = Object.values(hawiyah).filter(value => typeof value === 'function' && ('ɵcmp' in value || 'ɵdir' in value)) as never[];
let container: HTMLElement, settled: () => Promise<unknown>;
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }], three = [...options, { value: 'c', label: 'c' }];
const names = Object.keys(english);
const state = { options, three, nothing: () => undefined, always: () => true, files: ['selected', 'uploading', 'complete', 'error'].map((status, index) => ({ id: String(index), name: status, status, progress: 1 })), tree: [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }] };
const date = ['calendarLabel', 'openLabel', 'closeLabel', 'calendarSystemLabel', 'gregorianLabel', 'hijriLabel', 'previousLabel', 'nextLabel'];
const rows: [component: string, expected: string[], template: string, step?: () => Promise<void>][] = [
  ['Alert', ['closeLabel'], `<hw-alert (dismissed)="nothing()">x</hw-alert>`],
  ['AppShell', ['skipLabel'], `<hw-app-shell>x</hw-app-shell>`],
  ['AppliedFilters', ['getRemoveLabel'], `<hw-applied-filters label="f" [items]="[{ id: '1', label: 'City' }]" (removed)="nothing()" />`],
  ['AvatarGroup', ['getOverflowLabel'], `<hw-avatar-group label="p" [max]="1" [items]="$any([{ name: 'A' }, { name: 'B' }])" />`],
  ['Calendar', ['previousLabel', 'nextLabel', 'rangeLabel', 'unsupportedMessage'], `<hw-calendar label="c" value="1850-01-01" calendar="islamic-umalqura" />`],
  ['Carousel', ['previousLabel', 'nextLabel', 'indicatorsLabel', 'getSlideLabel'], `<hw-carousel label="c" emptyLabel="e" [slides]="$any([{ title: 'a' }, { title: 'b' }])" />`],
  ['CheckboxGroup', ['requiredMessage'], `<hw-checkbox-group label="c" required [options]="options" />`],
  ['Chip', ['removeLabel'], `<hw-chip (removed)="nothing()">x</hw-chip>`],
  ['Combobox', ['requiredMessage', 'getResultsMessage'], `<hw-combobox label="c" required [options]="options" emptyMessage="e" />`, async () => type('hw-combobox input', 'f')],
  ['ConfirmationPanel', ['copiedMessage', 'failedMessage'], `<hw-confirmation-panel title="t" referenceLabel="r" reference="1" copyLabel="Copy" />`, async () => copyBoth()],
  ['CopyButton', ['copiedMessage', 'failedMessage'], `<hw-copy-button label="c" text="1" />`, async () => copyBoth()],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'requiredMessage'], `<hw-date-fields label="d" required incompleteMessage="x" invalidMessage="x" />`],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'unsupportedMessage'], `<hw-date-fields label="d" value="1850-01-01" calendar="islamic-umalqura" incompleteMessage="x" invalidMessage="x" />`],
  ['DatePicker', [...date, 'rangeLabel', 'unsupportedMessage'], `<hw-date-picker label="d" value="1850-01-01" calendar="islamic-umalqura" invalidMessage="x" />`],
  ['DatePicker', [...date, 'unavailableMessage'], `<hw-date-picker label="d" value="2026-03-15" [isDateDisabled]="always" invalidMessage="x" />`],
  ['Dialog', ['closeLabel'], `<hw-dialog title="d" />`],
  ['Drawer', ['closeLabel'], `<hw-drawer title="d" />`],
  ['Link', ['externalLabel'], `<a hwLink href="/" external>x</a>`],
  ['NavigationDrawer', ['closeLabel', 'externalLabel'], `<hw-navigation-drawer title="d" navigationLabel="n" [items]="[{ id: 'l', label: 'l', href: '/', external: true }]" />`],
  ['Feedback', ['yesLabel', 'noLabel', 'commentLabel', 'submitLabel'], `<hw-feedback label="f" successMessage="s" />`, async () => click('.hw-feedback-actions button')],
  ['FileDropzone', ['dropLabel', 'getRejectedMessage'], `<hw-file-dropzone label="f" [maxSize]="1" />`, async () => choose('hw-file-dropzone input[type=file]')],
  ['FileUploadList', ['selectedLabel', 'uploadingLabel', 'completeLabel', 'errorLabel', 'getRetryLabel', 'retryLabel', 'getRemoveLabel', 'removeLabel'], `<hw-file-upload-list label="f" getProgressLabel="{label}" (removed)="nothing()" (retried)="nothing()" [files]="$any(files)" />`],
  ['FilterPanel', ['filterLabel', 'getActiveMessage', 'applyLabel', 'clearLabel'], `<hw-filter-panel label="f" [activeCount]="2" (cleared)="nothing()">x</hw-filter-panel>`],
  ['MobileTopBar', ['backLabel'], `<hw-mobile-top-bar title="t" backHref="/" />`],
  ['MobileTopBar', ['backLabel'], `<hw-mobile-top-bar title="t" (backRequested)="nothing()" showBackLabel />`],
  ['MultiSelect', ['requiredMessage', 'searchLabel', 'getResultsMessage'], `<hw-multi-select label="m" required [options]="options" emptyMessage="e" />`, async () => type('hw-multi-select input[type=search]', 'f')],
  ['NotificationList', ['unreadLabel', 'getMarkReadLabel', 'getDismissLabel'], `<hw-notification-list label="n" emptyMessage="e" [items]="[{ id: '1', title: 'T' }]" (markedRead)="nothing()" (dismissed)="nothing()" />`],
  ['Pagination', ['previousLabel', 'nextLabel', 'getPageLabel', 'getGapLabel', 'jumpLabel', 'goLabel'], `<hw-pagination label="p" [totalPages]="400" />`],
  ['PasswordField', ['showLabel'], `<hw-password-field label="p" />`],
  ['PasswordField', ['hideLabel'], `<hw-password-field label="p" visible toggleVariant="text" />`],
  ['PortalFooter', ['externalLabel'], `<hw-portal-footer [links]="[{ label: 'l', href: '/', external: true }]" navigationLabel="n" />`],
  ['PortalHeader', ['menuLabel', 'skipLabel', 'externalLabel'], `<hw-portal-header brand="b" navigationLabel="n" mainId="m" [links]="[{ label: 'l', href: '/', external: true }]" />`],
  ['PortalLayout', ['menuLabel', 'skipLabel', 'externalLabel'], `<hw-portal-layout brand="b" navigationLabel="n" [headerProps]="{ links: [{ label: 'l', href: '/', external: true }] }" [secondaryNavigation]="[{ label: 'l', href: '/', external: true }]" secondaryLabel="s" [footerProps]="{ links: [{ label: 'l', href: '/', external: true }] }" footerLabel="f">x</hw-portal-layout>`],
  ['Rating', ['getRatingLabel'], `<hw-rating label="r" />`],
  ['ResultsView', ['loadingMessage', 'sortLabel', 'pageSizeLabel'], `<hw-results-view title="r" status="loading" [sortOptions]="options" [pageSizeOptions]="[1, 2]">x</hw-results-view>`],
  ['ResultsView', ['retryLabel'], `<hw-results-view title="r" status="error" errorMessage="e" (retried)="nothing()">x</hw-results-view>`],
  ['SearchField', ['clearLabel', 'searchLabel', 'getResultsMessage'], `<hw-search-field label="s" showSearchButton [suggestions]="['first']" />`, async () => type('hw-search-field input', 'f')],
  ['SecondaryNav', ['externalLabel'], `<hw-secondary-nav label="s" [items]="[{ label: 'l', href: '/', external: true }]" />`],
  ['SideNavigation', ['externalLabel'], `<hw-side-navigation label="s" [items]="[{ id: 'l', label: 'l', href: '/', external: true }]" />`],
  ['SkipLink', ['skipLabel'], `<a hwSkipLink targetId="m"></a>`],
  ['SiteVerification', ['externalLabel'], `<hw-site-verification label="s" detailsLabel="d" domainLabel="d" domainDescription="d" httpsLabel="h" httpsDescription="h" registrationHref="/" registrationLabel="r" />`],
  ['StepProgress', ['completeLabel', 'upcomingLabel'], `<hw-step-progress label="s" [items]="three" [activeIndex]="1" getProgressLabel="{position}" />`],
  ['Stepper', ['completeLabel', 'upcomingLabel'], `<hw-stepper label="s" [items]="three" [activeIndex]="1" />`],
  ['SummaryList', ['getActionLabel', 'missingMessage'], `<hw-summary-list [items]="[{ id: '1', term: 't', actions: [{ value: 'c', label: 'getActionLabel' }] }]" (action)="nothing()" />`],
  ['Tabs', ['overflowLabel'], `<hw-tabs label="t"><hw-tab value="a" label="A">A</hw-tab></hw-tabs>`],
  ['TagInput', ['getRemoveLabel'], `<hw-tag-input label="t" [value]="['x']" />`],
  ['TagInput', ['requiredMessage'], `<hw-tag-input label="t" required />`],
  ['ToastRegion', ['getDismissLabel'], `<hw-toast-region label="t" [messages]="[{ id: '1', message: 'Saved' }]" (dismissed)="nothing()" />`],
  ['ToggleGroup', ['requiredMessage'], `<hw-toggle-group label="t" multiple required [options]="options" />`],
  ['TreeView', ['getExpandLabel'], `<hw-tree-view label="t" [items]="tree" />`],
  ['TreeView', ['getCollapseLabel'], `<hw-tree-view label="t" [expanded]="['a']" [items]="tree" />`],
];
const seen = new Set<string>();
const collect = () => { const text = container.innerHTML + [...container.querySelectorAll<HTMLInputElement>('input, select, textarea')].map(input => input.validationMessage).join('\n'); for (const match of text.matchAll(/(?:common|own):[\w.]+/g)) seen.add(match[0]); };
const settle = async () => { await settled(); collect(); };
async function click(selector: string) { container.querySelector<HTMLElement>(selector)!.click(); await settle(); }
async function type(selector: string, value: string) { const input = container.querySelector<HTMLInputElement>(selector)!; input.focus(); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); await settle(); }
async function choose(selector: string) { const input = container.querySelector<HTMLInputElement>(selector)!; Object.defineProperty(input, 'files', { configurable: true, value: [Object.defineProperty(new File(['x'], 'plan.pdf'), 'size', { value: 5000 })] }); input.dispatchEvent(new Event('change', { bubbles: true })); await settle(); }
async function copyBoth() {
  for (const works of [true, false]) {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: works ? () => Promise.resolve() : () => Promise.reject(new Error('no')) } });
    container.querySelector<HTMLElement>('.hw-copy button')!.click(); await new Promise(done => setTimeout(done, 5)); await settle();
  }
}
it.each(rows)('[angular-provider-matrix] %s %j', async (component, expected, template, step) => {
  const warnings = missingTextWarnings(); seen.clear();
  const texts = { ...Object.fromEntries(names.map(name => [name, `common:${name}`])), components: { [component]: Object.fromEntries(names.map(name => [name, `own:${component}.${name}`])) } };
  const given = signal<object>(texts), locale = signal('en-GB');
  class Host { constructor() { Object.assign(this, state); } }
  Component({ selector: 'app-root', changeDetection: ChangeDetectionStrategy.OnPush, imports: library, template })(Host);
  TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: given, locale })] });
  const fixture = TestBed.createComponent(Host); document.body.append(container = fixture.nativeElement); settled = () => fixture.whenStable(); await settle(); await step?.();
  expect({ seen: [...seen].sort(), warnings }).toEqual({ seen: expected.map(name => `own:${component}.${name}`).sort(), warnings: [] });
  seen.clear(); collect(); const before = [...seen].sort(), focus = document.activeElement;
  given.set(Object.fromEntries(names.map(name => [name, `common:next.${name}`]))); locale.set('ar-SA'); await fixture.whenStable(); seen.clear(); collect();
  expect([...seen].sort()).toEqual(before.map(entry => entry.replace(/own:[^.]+/, 'common:next')).sort()); expect(document.activeElement).toBe(focus);
});
