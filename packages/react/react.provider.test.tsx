import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PassThrough } from 'node:stream';
import { act, Suspense, use, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToPipeableStream, renderToString } from 'react-dom/server';
import { formatCalendarDate, getCalendarMonth, resetTextWarnings } from '@hawiyah/core';
import { Alert, AppliedFilters, Calendar, CheckboxGroup, Chip, Combobox, ConfirmationPanel, CopyButton, DataTable, DateFields, DatePicker, Dialog, Drawer, FileDropzone, FileUploadList, HawiyahProvider, MultiSelect, NavigationDrawer, NotificationList, Pagination, PortalLayout, RangeSlider, Rating, StepProgress, SummaryList, Tabs, TagInput, ToastRegion, ToggleGroup, TreeView } from './src/index.js';
import type { HawiyahTexts } from './src/index.js';
import { arabic, english } from '../core/test/fixtures/common-texts.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
async function render(node: ReactNode) { await act(async () => root.render(node)); }
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const all = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
const name = (selector: string) => container.querySelector(selector)?.getAttribute('aria-label');
const click = (element: Element | null | undefined) => act(async () => { (element as HTMLElement).click(); });
const nothing = () => undefined;
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }];

beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); warn.mockRestore(); });

it('[react-provider-order] takes the text at the component, then the one for the component, then the common one', async () => {
  const texts: HawiyahTexts = { closeLabel: 'Close', components: { Dialog: { closeLabel: 'Close window' } } };
  await render(<HawiyahProvider texts={texts}>
    <Dialog id="own" title="Terms" closeLabel="Back to the form" defaultOpen>Terms</Dialog>
    <Dialog id="exception" title="Terms" defaultOpen>Terms</Dialog>
    <Dialog id="empty" title="Terms" closeLabel="" defaultOpen>Terms</Dialog>
    <Alert onDismiss={nothing}>Saved</Alert>
  </HawiyahProvider>);
  expect(all('dialog').map(dialog => dialog.querySelector('header button')!.getAttribute('aria-label'))).toEqual(['Back to the form', 'Close window', 'Close window']);
  expect(name('.hw-alert button')).toBe('Close');
  expect(warnings()).toEqual([]);
});

it('[react-provider-owner] reads and reports the texts of a drawer and of a date field under the name the application wrote', async () => {
  const texts: HawiyahTexts = { ...english, components: { Dialog: { closeLabel: 'Close window' }, Drawer: { closeLabel: 'Close drawer' }, NavigationDrawer: { closeLabel: 'Close navigation' }, DatePicker: { closeLabel: 'Close calendar', previousLabel: 'Earlier month' }, Calendar: { previousLabel: 'Not this one' } } };
  const page = <><Drawer title="Filters" defaultOpen><Dialog title="Inside" defaultOpen>Inside</Dialog></Drawer><NavigationDrawer title="Menu" navigationLabel="Main" items={[]} defaultOpen /><DatePicker label="Date" locale="en-GB" invalidMessage="Not a date" /></>;
  await render(<HawiyahProvider texts={texts}>{page}</HawiyahProvider>);
  expect(all('dialog > header button').map(button => button.getAttribute('aria-label'))).toEqual(['Close drawer', 'Close window', 'Close navigation', 'Close calendar']);
  expect(name('.hw-calendar-prev')).toBe('Earlier month');
  expect(warnings()).toEqual([]);
  await render(page);
  const reports = warnings().map(message => message.match(/^Hawiyah: (\w+) requires "(\w+)"/)!.slice(1).join('.'));
  expect(reports.filter(report => report.endsWith('.closeLabel')).sort()).toEqual(['DatePicker.closeLabel', 'Dialog.closeLabel', 'Drawer.closeLabel', 'NavigationDrawer.closeLabel']);
  expect(reports.filter(report => report.startsWith('DatePicker.')).sort()).toEqual(['calendarLabel', 'calendarSystemLabel', 'closeLabel', 'gregorianLabel', 'hijriLabel', 'nextLabel', 'openLabel', 'previousLabel', 'unsupportedMessage'].map(text => `DatePicker.${text}`));
  expect(reports.some(report => report.startsWith('Calendar.'))).toBe(false);
});

it('[react-provider-owner] reads and reports the texts of the header and the footer in a page shell under the shell', async () => {
  const texts: HawiyahTexts = { ...english, components: { PortalLayout: { skipLabel: 'Skip to the service', menuLabel: 'Sections', externalLabel: 'new tab' }, PortalHeader: { skipLabel: 'Not this one', menuLabel: 'Not this one' }, PortalFooter: { externalLabel: 'Not this one' } } };
  const page = <PortalLayout brand="Portal" navigationLabel="Main" headerProps={{ links: [{ label: 'Home', href: '/' }] }} footerProps={{ groups: [{ title: 'More', links: [{ label: 'Terms', href: '/terms', external: true }] }] }}>Content</PortalLayout>;
  await render(<HawiyahProvider texts={texts}>{page}</HawiyahProvider>);
  expect(all('.hw-skip-link, .hw-portal-menu-toggle, .hw-portal-footer .hw-sr-only').map(part => part.textContent!.trim())).toEqual(['Skip to the service', 'Sections', 'new tab']);
  expect(warnings()).toEqual([]);
  await render(page);
  const reports = warnings().map(message => message.match(/^Hawiyah: (\w+) requires "(\w+)"/)!.slice(1));
  for (const text of ['skipLabel', 'menuLabel', 'externalLabel']) expect(reports.find(report => report[1] === text)![0], text).toBe('PortalLayout');
});

it('[react-provider-two-parts] speaks two languages in two parts of a page, and a part keeps what it does not replace', async () => {
  const parts = <><Pagination label="Results" totalPages={9} defaultPage={5} /><DateFields label="Birth date" incompleteMessage="x" invalidMessage="x" /></>;
  await render(<HawiyahProvider texts={english} locale="en-GB" calendar="islamic-umalqura">
    <section id="first">{parts}</section>
    <HawiyahProvider texts={arabic} locale="ar-SA"><section id="second" lang="ar" dir="rtl">{parts}<Calendar label="Calendar" value="2026-03-15" /></section></HawiyahProvider>
  </HawiyahProvider>);
  for (const [part, texts] of [['#first', english], ['#second', arabic]] as const) {
    expect(name(`${part} [data-hw-next]`)).toBe(texts.nextLabel);
    expect(name(`${part} [data-hw-page="5"]`)).toBe(texts.getPageLabel.replace('{page}', '5'));
    expect(all(`${part} .hw-date-fields-part .hw-label`).map(label => label.textContent)).toEqual([texts.dayLabel, texts.monthLabel, texts.yearLabel]);
  }
  expect(container.querySelector('#second .hw-calendar-heading [aria-live]')!.textContent).toBe(getCalendarMonth({ month: '2026-03-15', locale: 'ar-SA', calendar: 'islamic-umalqura', fixedWeeks: true }).label);
  expect(warnings()).toEqual([]);
});

it('[react-provider-change] a change of the texts and the language reaches everything that is open', async () => {
  let change!: (language: 'en' | 'ar') => void;
  function Application() {
    const [language, setLanguage] = useState<'en' | 'ar'>('en'); change = setLanguage;
    return <HawiyahProvider texts={language === 'ar' ? arabic : english} locale={language === 'ar' ? 'ar-SA' : 'en-GB'}><form>
      <DatePicker label="Date" invalidMessage="Not a date" defaultValue="2026-03-15" />
      <Combobox label="City" required options={options} emptyMessage="Nothing found" />
      <MultiSelect label="Cities" required options={options} emptyMessage="Nothing found" />
      <CheckboxGroup label="Days" required options={options} />
      <ToggleGroup label="Views" multiple required options={options} />
      <TagInput label="Tags" required />
    </form></HawiyahProvider>;
  }
  await render(<Application />);
  await click(container.querySelector('.hw-date-picker-trigger'));
  const dialog = container.querySelector('dialog')!, day = container.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')!;
  expect(dialog.open).toBe(true); expect(document.activeElement).toBe(day);
  const messages = () => ['[role=combobox]', '.hw-multi-select input[type=search], .hw-multi-select input[type=text]', '.hw-checkbox-group input', '.hw-toggle-group input[type=checkbox]', '.hw-tag-input input'].map(selector => container.querySelector<HTMLInputElement>(selector)!.validationMessage);
  const shown = (locale: string) => [getCalendarMonth({ month: '2026-03-15', locale, calendar: 'gregory', fixedWeeks: true }).label, formatCalendarDate('2026-03-15', { locale, calendar: 'gregory', dateStyle: 'full' })];
  const state = () => [container.querySelector('.hw-calendar-heading [aria-live]')!.textContent, container.querySelector('.hw-date-picker-value')!.textContent];
  expect(messages()).toEqual(Array(5).fill(english.requiredMessage)); expect(state()).toEqual(shown('en-GB'));
  await act(async () => change('ar'));
  expect(container.querySelector('dialog')).toBe(dialog); expect(dialog.open).toBe(true); expect(document.activeElement).toBe(day);
  expect(name('dialog > header button')).toBe(arabic.closeLabel);
  expect(container.querySelector('dialog > header h2')!.textContent).toBe(arabic.calendarLabel);
  expect(all('.hw-calendar-switch label').map(label => label.textContent)).toEqual([arabic.gregorianLabel, arabic.hijriLabel]);
  expect([name('.hw-calendar-prev'), name('.hw-calendar-next')]).toEqual([arabic.previousLabel, arabic.nextLabel]);
  expect(messages()).toEqual(Array(5).fill(arabic.requiredMessage)); expect(state()).toEqual(shown('ar-SA'));
  expect(warnings()).toEqual([]);
});

it('[react-provider-missing] reports a text that is missing everywhere once, with the provider, and renders nothing for it', async () => {
  const file = { emptyMessage: 'From the file', title: 'From the file' } as HawiyahTexts;
  await render(<HawiyahProvider texts={file} locale="en"><Dialog title="Terms">Terms</Dialog><Dialog title="Terms">Terms</Dialog><DataTable caption="Requests" columns={[]} rows={[]} emptyMessage={undefined as never} /></HawiyahProvider>);
  expect(all('dialog header button').map(button => button.hasAttribute('aria-label'))).toEqual([false, false]);
  expect(container.textContent).not.toContain('From the file');
  expect(warnings()).toEqual([
    'Hawiyah: Dialog requires "closeLabel". Hawiyah ships no built-in strings, so the application supplies this text, at the component or once in HawiyahProvider; nothing is rendered in its place.',
    'Hawiyah: DataTable requires "emptyMessage". Hawiyah ships no built-in strings, so the application supplies this text; nothing is rendered in its place.',
  ]);
});

it('[react-provider-template] fills a string with names in braces, at the component and in the provider', async () => {
  const bold = <b>Riyadh <i>North</i></b>;
  await render(<HawiyahProvider texts={{ ...english, getOverflowLabel: count => count === 1 ? 'one more' : `${count} more` }}>
    <TagInput label="Tags" defaultValue={['Jeddah']} />
    <TagInput label="Tags" defaultValue={['Abha']} getRemoveLabel="Delete {tag}" />
    <AppliedFilters label="Filters" items={[{ id: 'city', label: bold }]} onRemove={nothing} />
    <FileUploadList label="Files" files={[{ id: '1', name: 'plan.pdf', status: 'error', progress: 0 }]} onRemove={nothing} onRetry={nothing} />
    <NotificationList label="News" emptyMessage="x" items={[{ id: '1', title: bold }]} onRead={nothing} onDismiss={nothing} />
    <ToastRegion label="Messages" messages={[{ id: '1', message: 'Saved' }, { id: '2', title: 'Sent', message: 'Request 12' }]} onDismiss={nothing} />
    <TreeView label="Units" emptyMessage="None" items={[{ id: 'hr', label: 'People', children: [{ id: 'pay', label: 'Pay' }] }]} />
    <SummaryList items={[{ id: 'name', term: 'full name', value: 'Sara', actions: [{ id: 'change', label: 'Change' }] }]} onAction={nothing} />
    <Rating label="Rating" count={5} />
    <StepProgress label="Steps" items={options} activeIndex={0} getProgressLabel="Step {position} of {total}" getNextLabel="Next: {label}" />
    <RangeSlider label="Price" lowerLabel="From" upperLabel="To" defaultValue={[10, 20]} formatValue={value => `${value} SAR`} getRangeLabel="{lower} to {upper}" />
  </HawiyahProvider>);
  expect(all('.hw-tag-input button').map(button => button.getAttribute('aria-label'))).toEqual(['Remove Jeddah', 'Delete Abha']);
  expect(name('.hw-applied-filters button')).toBe('Remove Riyadh North');
  expect([name('[data-hw-retry]'), name('.hw-upload-list [data-hw-remove]')]).toEqual(['Try plan.pdf again', 'Remove plan.pdf']);
  expect([container.querySelector('[data-hw-mark-read]')!.textContent, name('.hw-notification-list [data-hw-dismiss]')]).toEqual(['Mark Riyadh North as read', 'Dismiss Riyadh North']);
  expect(all('.hw-toast [data-hw-dismiss]').map(button => button.getAttribute('aria-label'))).toEqual(['Dismiss Saved', 'Dismiss Sent']);
  expect(name('.hw-tree-toggle')).toBe('Expand People');
  expect(all('.hw-summary-list button, .hw-summary-list a').map(action => action.getAttribute('aria-label'))).toEqual(['Change full name: Sara']);
  expect(all('.hw-rating input').map(input => input.getAttribute('aria-label') ?? input.parentElement!.textContent).slice(0, 2)).toEqual(['1 of 5', '2 of 5']);
  expect([container.querySelector('.hw-stepper-position')!.textContent, container.querySelector('.hw-stepper-next')!.textContent]).toEqual(['Step 1 of 2', 'Next: Second']);
  expect(container.querySelector('.hw-range-slider-value')!.textContent).toBe('10 SAR to 20 SAR');
  expect(warnings()).toEqual([]);
});

it('[react-provider-unknown-name] leaves a name that the text does not have as it is written and reports it once', async () => {
  await render(<HawiyahProvider texts={{ ...english, getPageLabel: 'Page {page} of {pages}' }}><Pagination label="Results" totalPages={3} /></HawiyahProvider>);
  expect(name('[data-hw-page="2"]')).toBe('Page 2 of {pages}');
  expect(warnings()).toEqual(['Hawiyah: Pagination has no value for {pages} in "getPageLabel", so it stays as written. The names of this text are {page}.']);
});

it('[react-provider-parts] adds no part to a component, because only a text at the component does that', async () => {
  const file = { ...english, copyLabel: 'Copy', getSortLabel: 'Sort by {label}', getSelectedMessage: '{count} selected', getNextLabel: 'Next: {label}', getRangeLabel: '{lower} to {upper}' };
  await render(<HawiyahProvider texts={file} locale="en">
    <ConfirmationPanel title="Sent" referenceLabel="Number" reference="HW-12" />
    <DataTable caption="Requests" emptyMessage="x" columns={[{ key: 'name', label: 'Name', sortable: true }]} rows={[{ name: 'a' }]} />
    <FileDropzone label="Files" />
    <MultiSelect label="Cities" options={options} emptyMessage="x" />
    <StepProgress label="Steps" items={options} activeIndex={0} getProgressLabel="Step {position} of {total}" />
    <RangeSlider label="Price" lowerLabel="From" upperLabel="To" />
    <Chip>Riyadh</Chip>
  </HawiyahProvider>);
  expect(container.querySelector('.hw-copy, .hw-multi-select-selected, .hw-file-dropzone [role=status], .hw-stepper-next, .hw-range-slider-value, .hw-chip button')).toBeNull();
  expect(container.querySelector('th button')!.hasAttribute('aria-label')).toBe(false);
  expect(warnings()).toEqual([]);
});

it('[react-provider-locale] gives the language and the calendar to every component that has them, and one at the component comes first', async () => {
  const rows = [{ name: 'ز' }, { name: 'أ' }, { name: 'ب' }];
  const page = (calendar: 'gregory' | 'islamic-umalqura') => <HawiyahProvider texts={english} locale="ar-SA" calendar={calendar}>
    <DataTable caption="Names" emptyMessage="x" columns={[{ key: 'name', label: 'Name' }]} rows={rows} sortKey="name" />
    <Calendar label="One" value="2026-03-15" /><Calendar label="Two" value="2026-03-15" calendar="gregory" locale="en-GB" /><Calendar id="early" label="Three" value="1900-01-01" />
    <DatePicker label="Date" invalidMessage="x" defaultValue="2026-03-15" /><DatePicker label="Date" invalidMessage="x" defaultCalendar="gregory" />
  </HawiyahProvider>;
  await render(page('islamic-umalqura'));
  const month = (locale: string, calendar: 'gregory' | 'islamic-umalqura') => getCalendarMonth({ month: '2026-03-15', locale, calendar, fixedWeeks: true }).label;
  expect(all('tbody td').slice(0, 3).map(cell => cell.textContent)).toEqual(['أ', 'ب', 'ز']);
  expect(all('.hw-calendar-heading [aria-live]').slice(0, 2).map(heading => heading.textContent)).toEqual([month('ar-SA', 'islamic-umalqura'), month('en-GB', 'gregory')]);
  const systems = () => all('.hw-calendar-switch').map(group => group.dataset.calendar);
  expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  const early = () => container.querySelector('#early [role="status"]')!.textContent; expect(early()).toBe(english.unsupportedMessage);
  // The day that has the focus keeps it, although the other calendar shows it in another row.
  const day = (calendar: 'gregory' | 'islamic-umalqura', date = '2026-03-15') => formatCalendarDate(date, { locale: 'ar-SA', calendar, dateStyle: 'full' }), focused = () => document.activeElement!.getAttribute('aria-label');
  const focus = (label: string, part = '') => act(() => all(`${part} .hw-calendar-day`).find(button => button.getAttribute('aria-label') === label)!.focus());
  focus(day('islamic-umalqura'));
  await render(page('gregory')); expect(systems()).toEqual(['gregory', 'gregory']); expect(early()).toBe(''); expect(focused()).toBe(day('gregory'));
  // So does a day that is not in the month of the value there: the other calendar shows the month of that day.
  for (const part of ['.hw-calendar', '.hw-date-picker']) { focus(day('gregory', '2026-03-31'), part); await render(page('islamic-umalqura')); expect(focused(), part).toBe(day('islamic-umalqura', '2026-03-31')); await render(page('gregory')); }
  // The reader's own choice stays when the provider changes.
  await click(container.querySelector('.hw-calendar-switch input[value="islamic-umalqura"]')); expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  await render(page('islamic-umalqura')); await render(page('gregory')); expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  expect(warnings()).toEqual([]);
});

it('[react-provider-alone] needs no text at the component for what the provider holds', async () => {
  await render(<HawiyahProvider texts={english} locale="en" calendar="islamic-umalqura">
    <PortalLayout brand="Portal" navigationLabel="Main" footerProps={{ groups: [{ title: 'More', links: [{ label: 'Terms', href: '/terms', external: true }] }] }}>Content</PortalLayout>
    <CopyButton label="Copy the number" text="12" /><Tabs label="Parts" items={[{ value: 'a', label: 'A', content: 'A' }]} /><Combobox label="City" options={options} emptyMessage="x" />
  </HawiyahProvider>);
  expect(container.querySelector('.hw-skip-link')!.textContent).toBe('Skip to content');
  expect(container.querySelector('.hw-portal-footer .hw-sr-only')!.textContent!.trim()).toBe('opens in a new window');
  expect(warnings()).toEqual([]);
});

// The last test of the file: the server renderer leaves its mark on the context, and the browser renderer reports it.
it('[react-provider-requests] keeps two requests that are rendered at the same time apart', async () => {
  const gate = () => { let open!: () => void; const wait = new Promise<void>(done => { open = done; }); return { wait, open }; };
  function Late({ wait }: { wait: Promise<void> }) { use(wait); return <><Pagination label="p" totalPages={3} /><Calendar label="c" value="2026-03-15" /></>; }
  const request = (texts: HawiyahTexts, locale: string, wait: Promise<void>) => new Promise<string>((done, fail) => {
    const sink = new PassThrough(); let html = '';
    sink.on('data', chunk => { html += String(chunk); }); sink.on('end', () => done(html));
    const stream = renderToPipeableStream(<HawiyahProvider texts={texts} locale={locale}><Alert onDismiss={nothing}>a</Alert><Suspense fallback="…"><Late wait={wait} /></Suspense></HawiyahProvider>, { onAllReady: () => stream.pipe(sink), onError: fail });
  });
  const first = gate(), second = gate();
  const answers = Promise.all([request(english, 'en-GB', first.wait), request(arabic, 'ar-SA', second.wait)]);
  await new Promise(done => setTimeout(done, 20)); second.open(); await new Promise(done => setTimeout(done, 20)); first.open();
  const [one, two] = await answers;
  for (const [html, own, other, locale] of [[one, english, arabic, 'en-GB'], [two, arabic, english, 'ar-SA']] as const) {
    for (const key of ['closeLabel', 'nextLabel'] as const) { expect(html).toContain(`aria-label="${own[key]}"`); expect(html).not.toContain(`aria-label="${other[key]}"`); }
    expect(html).toContain(getCalendarMonth({ month: '2026-03-15', locale, calendar: 'gregory', fixedWeeks: true }).label);
  }
  expect(renderToString(<Alert onDismiss={nothing}>a</Alert>)).not.toContain('aria-label="');
});
