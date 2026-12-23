// @vitest-environment jsdom
// Every component with the common texts that it shows, below a provider whose text for the component is not the common one.
// The first look has to find exactly these texts, all from `components`; the second look, after a change of the provider,
// the new common ones in the same places and the focus where it was. A new component gets a row in each adapter.
// The visible text of an action is part of its name, so its row uses the name of the text for it.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, shallowRef } from 'vue';
import type { App, VNodeChild } from 'vue';
import { resetTextWarnings } from '@hawiyah/core';
import * as H from '../src/index.js';
import { english } from '../../core/test/fixtures/common-texts.js';

let app: App | undefined; let container: HTMLDivElement; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement('div'); document.body.append(container);
});
afterEach(() => { app?.unmount(); container.remove(); warn.mockRestore(); });
const nothing = () => undefined;
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }];
const names = Object.keys(english);
const c = (component: unknown, props: Record<string, unknown>, slot?: () => VNodeChild) => h(component as never, props as never, slot as never);
const file = (name: string) => Object.defineProperty(new File(['x'], name), 'size', { value: 5000 });
const date = ['calendarLabel', 'openLabel', 'closeLabel', 'calendarSystemLabel', 'gregorianLabel', 'hijriLabel', 'previousLabel', 'nextLabel'];
const rows: [component: string, expected: string[], node: () => VNodeChild, step?: () => Promise<void>][] = [
  ['Alert', ['closeLabel'], () => c(H.Alert, { onDismiss: nothing }, () => 'x')],
  ['AppShell', ['skipLabel'], () => c(H.AppShell, {}, () => 'x')],
  ['AppliedFilters', ['getRemoveLabel'], () => c(H.AppliedFilters, { label: 'f', items: [{ id: '1', label: 'City' }], onRemove: nothing })],
  ['AvatarGroup', ['getOverflowLabel'], () => c(H.AvatarGroup, { label: 'p', max: 1, items: [{ name: 'A' }, { name: 'B' }] })],
  ['Calendar', ['previousLabel', 'nextLabel', 'rangeLabel', 'unsupportedMessage'], () => c(H.Calendar, { label: 'c', modelValue: '1850-01-01', calendar: 'islamic-umalqura' })],
  ['Carousel', ['previousLabel', 'nextLabel', 'indicatorsLabel', 'getSlideLabel'], () => c(H.Carousel, { label: 'c', emptyLabel: 'e', slides: ['a', 'b'] })],
  ['CheckboxGroup', ['requiredMessage'], () => c(H.CheckboxGroup, { label: 'c', required: true, options })],
  ['Chip', ['removeLabel'], () => c(H.Chip, { label: 'x', onRemove: nothing })],
  ['Combobox', ['requiredMessage', 'getResultsMessage'], () => c(H.Combobox, { label: 'c', required: true, options, emptyMessage: 'e' }), async () => type('.hw-combobox input', 'f')],
  ['ConfirmationPanel', ['copiedMessage', 'failedMessage'], () => c(H.ConfirmationPanel, { title: 't', referenceLabel: 'r', reference: '1', copyLabel: 'Copy' }), async () => copyBoth()],
  ['CopyButton', ['copiedMessage', 'failedMessage'], () => c(H.CopyButton, { label: 'c', text: '1' }), async () => copyBoth()],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'requiredMessage'], () => c(H.DateFields, { label: 'd', required: true, incompleteMessage: 'x', invalidMessage: 'x' })],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'unsupportedMessage'], () => c(H.DateFields, { label: 'd', defaultValue: '1850-01-01', calendar: 'islamic-umalqura', incompleteMessage: 'x', invalidMessage: 'x' })],
  ['DatePicker', [...date, 'rangeLabel', 'unsupportedMessage'], () => c(H.DatePicker, { label: 'd', defaultValue: '1850-01-01', defaultCalendar: 'islamic-umalqura', invalidMessage: 'x' })],
  ['DatePicker', [...date, 'unavailableMessage'], () => c(H.DatePicker, { label: 'd', defaultValue: '2026-03-15', isDateDisabled: () => true, invalidMessage: 'x' })],
  ['Dialog', ['closeLabel'], () => c(H.Dialog, { title: 'd', defaultOpen: true })],
  ['Drawer', ['closeLabel'], () => c(H.Drawer, { title: 'd', defaultOpen: true })],
  ['Link', ['externalLabel'], () => c(H.Link, { href: '/', external: true }, () => 'x')],
  ['NavigationDrawer', ['closeLabel', 'externalLabel'], () => c(H.NavigationDrawer, { title: 'd', navigationLabel: 'n', items: [{ id: 'l', label: 'l', href: '/', external: true }], defaultOpen: true })],
  ['Feedback', ['yesLabel', 'noLabel', 'commentLabel', 'submitLabel'], () => c(H.Feedback, { label: 'f', successMessage: 's' }), async () => click('.hw-feedback-actions button')],
  ['FileDropzone', ['dropLabel', 'getRejectedMessage'], () => c(H.FileDropzone, { label: 'f', maxSize: 1 }), async () => choose('.hw-file-dropzone input[type=file]')],
  ['FileUploadList', ['selectedLabel', 'uploadingLabel', 'completeLabel', 'errorLabel', 'getRetryLabel', 'retryLabel', 'getRemoveLabel', 'removeLabel'], () => c(H.FileUploadList, { label: 'f', getProgressLabel: '{label}', onRemove: nothing, onRetry: nothing, files: ['selected', 'uploading', 'complete', 'error'].map((status, index) => ({ id: String(index), name: status, status, progress: 1 })) })],
  ['FilterPanel', ['filterLabel', 'getActiveMessage', 'applyLabel', 'clearLabel'], () => c(H.FilterPanel, { label: 'f', activeCount: 2, onClear: nothing }, () => 'x')],
  ['MobileTopBar', ['backLabel'], () => c(H.MobileTopBar, { title: 't', backHref: '/' })],
  ['MobileTopBar', ['backLabel'], () => c(H.MobileTopBar, { title: 't', onBack: nothing, showBackLabel: true })],
  ['MultiSelect', ['requiredMessage', 'searchLabel', 'getResultsMessage'], () => c(H.MultiSelect, { label: 'm', required: true, options, emptyMessage: 'e' }), async () => type('.hw-multi-select input[type=search], .hw-multi-select input[type=text]', 'f')],
  ['NotificationList', ['unreadLabel', 'getMarkReadLabel', 'getDismissLabel'], () => c(H.NotificationList, { label: 'n', emptyMessage: 'e', items: [{ id: '1', title: 'T' }], onRead: nothing, onDismiss: nothing })],
  ['Pagination', ['previousLabel', 'nextLabel', 'getPageLabel', 'getGapLabel', 'jumpLabel', 'goLabel'], () => c(H.Pagination, { label: 'p', totalPages: 400 })],
  ['PasswordField', ['showLabel'], () => c(H.PasswordField, { label: 'p' })],
  ['PasswordField', ['hideLabel'], () => c(H.PasswordField, { label: 'p', defaultVisible: true, toggleVariant: 'text' })],
  ['PortalFooter', ['externalLabel'], () => c(H.PortalFooter, { links: [{ label: 'l', href: '/', external: true }], navigationLabel: 'n' })],
  ['PortalHeader', ['menuLabel', 'skipLabel', 'externalLabel'], () => c(H.PortalHeader, { brand: 'b', navigationLabel: 'n', mainId: 'm', links: [{ label: 'l', href: '/', external: true }] })],
  ['PortalLayout', ['menuLabel', 'skipLabel', 'externalLabel'], () => c(H.PortalLayout, { brand: 'b', navigationLabel: 'n', headerProps: { links: [{ label: 'l', href: '/', external: true }] }, secondaryNavigation: [{ label: 'l', href: '/', external: true }], secondaryLabel: 's', footerProps: { links: [{ label: 'l', href: '/', external: true }] }, footerLabel: 'f' })],
  ['Rating', ['getRatingLabel'], () => c(H.Rating, { label: 'r' })],
  ['ResultsView', ['loadingMessage', 'sortLabel', 'pageSizeLabel'], () => c(H.ResultsView, { title: 'r', status: 'loading', sortOptions: options, pageSizeOptions: [1, 2] })],
  ['ResultsView', ['retryLabel'], () => c(H.ResultsView, { title: 'r', status: 'error', errorMessage: 'e', onRetry: nothing })],
  ['SearchField', ['clearLabel', 'searchLabel', 'getResultsMessage'], () => c(H.SearchField, { label: 's', showSearchButton: true, suggestions: ['first'] }), async () => type('.hw-search-field input', 'f')],
  ['SecondaryNav', ['externalLabel'], () => c(H.SecondaryNav, { label: 's', items: [{ label: 'l', href: '/', external: true }] })],
  ['SideNavigation', ['externalLabel'], () => c(H.SideNavigation, { label: 's', items: [{ id: 'l', label: 'l', href: '/', external: true }] })],
  ['SkipLink', ['skipLabel'], () => c(H.SkipLink, { targetId: 'm' })],
  ['SiteVerification', ['externalLabel'], () => c(H.SiteVerification, { label: 's', detailsLabel: 'd', domainLabel: 'd', domainDescription: 'd', httpsLabel: 'h', httpsDescription: 'h', registrationHref: '/', registrationLabel: 'r' })],
  ['StepProgress', ['completeLabel', 'upcomingLabel'], () => c(H.StepProgress, { label: 's', items: [...options, { value: 'c', label: 'c' }], activeIndex: 1, getProgressLabel: '{position}' })],
  ['Stepper', ['completeLabel', 'upcomingLabel'], () => c(H.Stepper, { label: 's', items: [...options, { value: 'c', label: 'c' }], activeIndex: 1 })],
  ['SummaryList', ['getActionLabel', 'missingMessage'], () => c(H.SummaryList, { items: [{ id: '1', term: 't', actions: [{ value: 'c', label: 'getActionLabel' }] }], onAction: nothing })],
  ['Tabs', ['overflowLabel'], () => c(H.Tabs, { label: 't', overflow: 'menu', items: [{ value: 'a', label: 'A', content: 'A' }] })],
  ['TagInput', ['getRemoveLabel'], () => c(H.TagInput, { label: 't', defaultValue: ['x'] })],
  ['TagInput', ['requiredMessage'], () => c(H.TagInput, { label: 't', required: true })],
  ['ToastRegion', ['getDismissLabel'], () => c(H.ToastRegion, { label: 't', messages: [{ id: '1', message: 'Saved' }], onDismiss: nothing })],
  ['ToggleGroup', ['requiredMessage'], () => c(H.ToggleGroup, { label: 't', multiple: true, required: true, options })],
  ['TreeView', ['getExpandLabel'], () => c(H.TreeView, { label: 't', items: [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }] })],
  ['TreeView', ['getCollapseLabel'], () => c(H.TreeView, { label: 't', defaultExpanded: ['a'], items: [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }] })],
];
const seen = new Set<string>();
const collect = () => { const text = container.innerHTML + [...container.querySelectorAll<HTMLInputElement>('input, select, textarea')].map(input => input.validationMessage).join('\n'); for (const match of text.matchAll(/(?:common|own):[\w.]+/g)) seen.add(match[0]); };
const settle = async () => { await nextTick(); await nextTick(); collect(); };
async function click(selector: string) { container.querySelector<HTMLElement>(selector)!.click(); await settle(); }
async function type(selector: string, value: string) { const input = container.querySelector<HTMLInputElement>(selector)!; input.focus(); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); await settle(); }
async function choose(selector: string) { const input = container.querySelector<HTMLInputElement>(selector)!; Object.defineProperty(input, 'files', { configurable: true, value: [file('plan.pdf')] }); input.dispatchEvent(new Event('change', { bubbles: true })); await settle(); }
async function copyBoth() {
  for (const works of [true, false]) {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: works ? () => Promise.resolve() : () => Promise.reject(new Error('no')) } });
    container.querySelector<HTMLElement>('.hw-copy button')!.click(); await new Promise(done => setTimeout(done, 5)); await settle();
  }
}
it.each(rows)('[vue-provider-matrix] %s %j', async (component, expected, node, step) => {
  seen.clear();
  const texts = { ...Object.fromEntries(names.map(name => [name, `common:${name}`])), components: { [component]: Object.fromEntries(names.map(name => [name, `own:${component}.${name}`])) } };
  const given = shallowRef<object>(texts), locale = shallowRef('en-GB'); app = createApp({ render: () => h('main', {}, [node()]) }); app.use(H.createHawiyah({ texts: given, locale })); app.mount(container); await settle(); await step?.();
  const warnings = (warn.mock.calls as unknown[][]).map(call => String(call[0]));
  expect({ seen: [...seen].sort(), warnings }).toEqual({ seen: expected.map(name => `own:${component}.${name}`).sort(), warnings: [] });
  seen.clear(); collect(); const before = [...seen].sort(), focus = document.activeElement;
  given.value = Object.fromEntries(names.map(name => [name, `common:next.${name}`])); locale.value = 'ar-SA'; await nextTick(); seen.clear(); collect();
  expect([...seen].sort()).toEqual(before.map(entry => entry.replace(/own:[^.]+/, 'common:next')).sort()); expect(document.activeElement).toBe(focus);
});
