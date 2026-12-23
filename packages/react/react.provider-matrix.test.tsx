// Every component with the common texts that it shows, below a provider whose text for the component is not the common one.
// The first look has to find exactly these texts, all from `components`; the second look, after a change of the provider,
// the new common ones in the same places and the focus where it was. A new component gets a row in each adapter.
// The visible text of an action is part of its name, so its row uses the name of the text for it.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { resetTextWarnings } from '@hawiyah/core';
import * as H from './src/index.js';
import { english } from '../core/test/fixtures/common-texts.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); warn.mockRestore(); });
const nothing = () => undefined;
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }];
const names = Object.keys(english);
const file = (name: string) => Object.defineProperty(new File(['x'], name), 'size', { value: 5000 });
const rows: [component: string, expected: string[], node: ReactNode, step?: () => Promise<void>][] = [
  ['Alert', ['closeLabel'], <H.Alert onDismiss={nothing}>x</H.Alert>],
  ['AppShell', ['skipLabel'], <H.AppShell>x</H.AppShell>],
  ['AppliedFilters', ['getRemoveLabel'], <H.AppliedFilters label="f" items={[{ id: '1', label: 'City' }]} onRemove={nothing} />],
  ['AvatarGroup', ['getOverflowLabel'], <H.AvatarGroup label="p" max={1} items={[{ name: 'A' }, { name: 'B' }] as never} />],
  ['Calendar', ['previousLabel', 'nextLabel', 'rangeLabel', 'unsupportedMessage'], <H.Calendar label="c" value="1850-01-01" calendar="islamic-umalqura" />],
  ['Carousel', ['previousLabel', 'nextLabel', 'indicatorsLabel', 'getSlideLabel'], <H.Carousel label="c" emptyLabel="e" slides={['a', 'b']} />],
  ['CheckboxGroup', ['requiredMessage'], <H.CheckboxGroup label="c" required options={options} />],
  ['Chip', ['removeLabel'], <H.Chip onRemove={nothing}>x</H.Chip>],
  ['Combobox', ['requiredMessage', 'getResultsMessage'], <H.Combobox label="c" required options={options} emptyMessage="e" />, async () => type('.hw-combobox input', 'f')],
  ['ConfirmationPanel', ['copiedMessage', 'failedMessage'], <H.ConfirmationPanel title="t" referenceLabel="r" reference="1" copyLabel="Copy" />, async () => copyBoth()],
  ['CopyButton', ['copiedMessage', 'failedMessage'], <H.CopyButton label="c" text="1" />, async () => copyBoth()],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'requiredMessage'], <H.DateFields label="d" required incompleteMessage="x" invalidMessage="x" />],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'unsupportedMessage'], <H.DateFields label="d" defaultValue="1850-01-01" calendar="islamic-umalqura" incompleteMessage="x" invalidMessage="x" />],
  ['DatePicker', ['calendarLabel', 'openLabel', 'closeLabel', 'calendarSystemLabel', 'gregorianLabel', 'hijriLabel', 'previousLabel', 'nextLabel', 'rangeLabel', 'unsupportedMessage'], <H.DatePicker label="d" defaultValue="1850-01-01" defaultCalendar="islamic-umalqura" invalidMessage="x" />],
  ['DatePicker', ['calendarLabel', 'openLabel', 'closeLabel', 'calendarSystemLabel', 'gregorianLabel', 'hijriLabel', 'previousLabel', 'nextLabel', 'unavailableMessage'], <H.DatePicker label="d" defaultValue="2026-03-15" isDateDisabled={() => true} invalidMessage="x" />],
  ['Dialog', ['closeLabel'], <H.Dialog title="d" defaultOpen>x</H.Dialog>],
  ['Drawer', ['closeLabel'], <H.Drawer title="d" defaultOpen>x</H.Drawer>],
  ['Link', ['externalLabel'], <H.Link href="/" external>x</H.Link>],
  ['NavigationDrawer', ['closeLabel', 'externalLabel'], <H.NavigationDrawer title="d" navigationLabel="n" items={[{ id: 'l', label: 'l', href: '/', external: true }]} defaultOpen />],
  ['Feedback', ['yesLabel', 'noLabel', 'commentLabel', 'submitLabel'], <H.Feedback label="f" successMessage="s" />, async () => click('.hw-feedback-actions button')],
  ['FileDropzone', ['dropLabel', 'getRejectedMessage'], <H.FileDropzone label="f" maxSize={1} />, async () => choose('.hw-file-dropzone input[type=file]')],
  ['FileUploadList', ['selectedLabel', 'uploadingLabel', 'completeLabel', 'errorLabel', 'getRetryLabel', 'retryLabel', 'getRemoveLabel', 'removeLabel'], <H.FileUploadList label="f" getProgressLabel="{label}" onRemove={nothing} onRetry={nothing} files={(['selected', 'uploading', 'complete', 'error'] as const).map((status, index) => ({ id: String(index), name: status, status, progress: 1 }))} />],
  ['FilterPanel', ['filterLabel', 'getActiveMessage', 'applyLabel', 'clearLabel'], <H.FilterPanel label="f" activeCount={2} onClear={nothing}>x</H.FilterPanel>],
  ['MobileTopBar', ['backLabel'], <H.MobileTopBar title="t" backHref="/" />],
  ['MobileTopBar', ['backLabel'], <H.MobileTopBar title="t" onBack={nothing} showBackLabel />],
  ['MultiSelect', ['requiredMessage', 'searchLabel', 'getResultsMessage'], <H.MultiSelect label="m" required options={options} emptyMessage="e" />, async () => type('.hw-multi-select input[type=search], .hw-multi-select input[type=text]', 'f')],
  ['NotificationList', ['unreadLabel', 'getMarkReadLabel', 'getDismissLabel'], <H.NotificationList label="n" emptyMessage="e" items={[{ id: '1', title: 'T' }]} onRead={nothing} onDismiss={nothing} />],
  ['Pagination', ['previousLabel', 'nextLabel', 'getPageLabel', 'getGapLabel', 'jumpLabel', 'goLabel'], <H.Pagination label="p" totalPages={400} />],
  ['PasswordField', ['showLabel'], <H.PasswordField label="p" />],
  ['PasswordField', ['hideLabel'], <H.PasswordField label="p" defaultVisible />],
  ['PortalFooter', ['externalLabel'], <H.PortalFooter links={[{ label: 'l', href: '/', external: true }]} navigationLabel="n" />],
  ['PortalHeader', ['menuLabel', 'skipLabel', 'externalLabel'], <H.PortalHeader brand="b" navigationLabel="n" mainId="m" links={[{ label: 'l', href: '/', external: true }]} />],
  ['PortalLayout', ['menuLabel', 'skipLabel', 'externalLabel'], <H.PortalLayout brand="b" navigationLabel="n" headerProps={{ links: [{ label: 'l', href: '/', external: true }] }} secondaryNavigation={[{ label: 'l', href: '/', external: true }]} secondaryLabel="s" footerProps={{ links: [{ label: 'l', href: '/', external: true }] }} footerLabel="f">x</H.PortalLayout>],
  ['Rating', ['getRatingLabel'], <H.Rating label="r" />],
  ['ResultsView', ['loadingMessage', 'sortLabel', 'pageSizeLabel'], <H.ResultsView title="r" status="loading" sortOptions={options} pageSizeOptions={[1, 2]}>x</H.ResultsView>],
  ['ResultsView', ['retryLabel'], <H.ResultsView title="r" status="error" errorMessage="e" onRetry={nothing}>x</H.ResultsView>],
  ['SearchField', ['clearLabel', 'searchLabel', 'getResultsMessage'], <H.SearchField label="s" showSearchButton suggestions={['first']} />, async () => type('.hw-search-field input', 'f')],
  ['SecondaryNav', ['externalLabel'], <H.SecondaryNav label="s" items={[{ label: 'l', href: '/', external: true }]} />],
  ['SideNavigation', ['externalLabel'], <H.SideNavigation label="s" items={[{ id: 'l', label: 'l', href: '/', external: true }]} />],
  ['SkipLink', ['skipLabel'], <H.SkipLink targetId="m" />],
  ['SiteVerification', ['externalLabel'], <H.SiteVerification label="s" detailsLabel="d" domainLabel="d" domainDescription="d" httpsLabel="h" httpsDescription="h" registrationHref="/" registrationLabel="r" />],
  ['StepProgress', ['completeLabel', 'upcomingLabel'], <H.StepProgress label="s" items={[...options, { value: 'c', label: 'c' }]} activeIndex={1} getProgressLabel="{position}" />],
  ['Stepper', ['completeLabel', 'upcomingLabel'], <H.Stepper label="s" items={[...options, { value: 'c', label: 'c' }]} activeIndex={1} />],
  ['SummaryList', ['getActionLabel', 'missingMessage'], <H.SummaryList items={[{ id: '1', term: 't', actions: [{ value: 'c', label: 'getActionLabel' }] }]} onAction={nothing} />],
  ['Tabs', ['overflowLabel'], <H.Tabs label="t" overflow="menu" items={[{ value: 'a', label: 'A', content: 'A' }]} />],
  ['TagInput', ['getRemoveLabel'], <H.TagInput label="t" defaultValue={['x']} />],
  ['TagInput', ['requiredMessage'], <H.TagInput label="t" required />],
  ['ToastRegion', ['getDismissLabel'], <H.ToastRegion label="t" messages={[{ id: '1', message: 'Saved' }]} onDismiss={nothing} />],
  ['ToggleGroup', ['requiredMessage'], <H.ToggleGroup label="t" multiple required options={options} />],
  ['TreeView', ['getExpandLabel'], <H.TreeView label="t" items={[{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }]} />],
  ['TreeView', ['getCollapseLabel'], <H.TreeView label="t" defaultExpanded={['a']} items={[{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }]} />],
];
const seen = new Set<string>();
const collect = () => { const text = container.innerHTML + [...container.querySelectorAll<HTMLInputElement>('input, select, textarea')].map(input => input.validationMessage).join('\n'); for (const match of text.matchAll(/(?:common|own):[\w.]+/g)) seen.add(match[0]); };
async function click(selector: string) { await act(async () => container.querySelector<HTMLElement>(selector)!.click()); collect(); }
async function type(selector: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(selector)!;
  await act(async () => { input.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); }); collect();
}
async function choose(selector: string) {
  const input = container.querySelector<HTMLInputElement>(selector)!; Object.defineProperty(input, 'files', { configurable: true, value: [file('plan.pdf')] });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); collect();
}
async function copyBoth() {
  for (const works of [true, false]) {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: works ? () => Promise.resolve() : () => Promise.reject(new Error('no')) } });
    await act(async () => { container.querySelector<HTMLElement>('.hw-copy button')!.click(); await new Promise(done => setTimeout(done, 5)); }); collect();
  }
}
it.each(rows)('[react-provider-matrix] %s %j', async (component, expected, node, step) => {
  seen.clear();
  const texts = { ...Object.fromEntries(names.map(name => [name, `common:${name}`])), components: { [component]: Object.fromEntries(names.map(name => [name, `own:${component}.${name}`])) } };
  await act(async () => root.render(<H.HawiyahProvider texts={texts} locale="en-GB">{node}</H.HawiyahProvider>)); collect(); await step?.();
  const warnings = (warn.mock.calls as unknown[][]).map(call => String(call[0]));
  expect({ seen: [...seen].sort(), warnings }).toEqual({ seen: expected.map(name => `own:${component}.${name}`).sort(), warnings: [] });
  seen.clear(); collect(); const before = [...seen].sort(), focus = document.activeElement;
  await act(async () => root.render(<H.HawiyahProvider texts={Object.fromEntries(names.map(name => [name, `common:next.${name}`]))} locale="ar-SA">{node}</H.HawiyahProvider>)); seen.clear(); collect();
  expect([...seen].sort()).toEqual(before.map(entry => entry.replace(/own:[^.]+/, 'common:next')).sort()); expect(document.activeElement).toBe(focus);
});
