// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, reactive, ref, shallowRef } from 'vue';
import type { App, Component, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { formatCalendarDate, getCalendarMonth, resetTextWarnings } from '@hawiyah/core';
import { Alert, AppliedFilters, Calendar, CheckboxGroup, Chip, Combobox, ConfirmationPanel, createHawiyah, DataTable, DateFields, DatePicker, Dialog, Drawer, FileDropzone, FileUploadList, HawiyahProvider, MultiSelect, NavigationDrawer, NotificationList, Pagination, PasswordField, PortalLayout, RangeSlider, Rating, StepProgress, SummaryList, Tabs, TagInput, ToastRegion, ToggleGroup, TreeView } from '../src/index.js';
import type { HawiyahOptions, HawiyahTexts } from '../src/index.js';
import { arabic, english } from '../../core/test/fixtures/common-texts.js';

const apps: App[] = []; let container: HTMLDivElement; let warn: ReturnType<typeof vi.spyOn>;
function mount(render: () => VNodeChild, options?: HawiyahOptions) {
  const app = createApp({ render: () => h('main', {}, [render()]) }); if (options) app.use(createHawiyah(options));
  apps.push(app); app.mount(container); return nextTick();
}
// Deliberately without the texts that another component needs at the component: the warning is the point.
const loose = (component: unknown) => component as Component;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]));
const all = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
const name = (selector: string) => container.querySelector(selector)?.getAttribute('aria-label');
const nothing = () => undefined;
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }];

beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement('div'); document.body.append(container);
});
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); container.remove(); vi.restoreAllMocks(); });

it('[vue-provider-order] takes the text at the component, then the one for the component, then the common one', async () => {
  await mount(() => [
    h(Dialog, { title: 'Terms', closeLabel: 'Back to the form', defaultOpen: true }), h(Dialog, { title: 'Terms', defaultOpen: true }), h(Dialog, { title: 'Terms', closeLabel: '', defaultOpen: true }),
    h(Alert, { onDismiss: nothing }, () => 'Saved'),
  ], { texts: { closeLabel: 'Close', components: { Dialog: { closeLabel: 'Close window' } } } });
  expect(all('dialog > header button').map(button => button.getAttribute('aria-label'))).toEqual(['Back to the form', 'Close window', 'Close window']);
  expect(name('.hw-alert button')).toBe('Close');
  expect(warnings()).toEqual([]);
});

it('[vue-provider-owner] reads and reports the texts of a drawer and of a date field under the name the application wrote', async () => {
  const texts: HawiyahTexts = { ...english, components: { Dialog: { closeLabel: 'Close window' }, Drawer: { closeLabel: 'Close drawer' }, NavigationDrawer: { closeLabel: 'Close navigation' }, DatePicker: { closeLabel: 'Close calendar', previousLabel: 'Earlier month' }, Calendar: { previousLabel: 'Not this one' } } };
  const given = shallowRef<HawiyahTexts | undefined>(texts);
  await mount(() => [
    h(Drawer, { title: 'Filters', defaultOpen: true }, () => h(Dialog, { title: 'Inside', defaultOpen: true })),
    h(NavigationDrawer, { title: 'Menu', navigationLabel: 'Main', items: [], defaultOpen: true }, { user: () => h(Drawer, { title: 'Account', defaultOpen: true }) }),
    h(DatePicker, { label: 'Date', locale: 'en-GB', invalidMessage: 'Not a date' }),
  ], { texts: given });
  expect(all('dialog > header button').map(button => button.getAttribute('aria-label'))).toEqual(['Close drawer', 'Close window', 'Close navigation', 'Close drawer', 'Close calendar']);
  expect(name('.hw-calendar-prev')).toBe('Earlier month');
  expect(warnings()).toEqual([]);
  given.value = undefined; await nextTick();
  const reports = warnings().map(message => message.match(/^Hawiyah: (\w+) requires "(\w+)"/)!.slice(1).join('.'));
  expect(reports.filter(report => report.endsWith('.closeLabel')).sort()).toEqual(['DatePicker.closeLabel', 'Dialog.closeLabel', 'Drawer.closeLabel', 'NavigationDrawer.closeLabel']);
  expect(reports.filter(report => report.startsWith('DatePicker.')).sort()).toEqual(['calendarLabel', 'calendarSystemLabel', 'closeLabel', 'gregorianLabel', 'hijriLabel', 'nextLabel', 'openLabel', 'previousLabel'].map(text => `DatePicker.${text}`));
  expect(reports.some(report => report.startsWith('Calendar.'))).toBe(false);
});

it('[vue-provider-owner] reads and reports the texts of the header and the footer in a page shell under the shell', async () => {
  const texts: HawiyahTexts = { ...english, components: { PortalLayout: { skipLabel: 'Skip to the service', menuLabel: 'Sections', externalLabel: 'new tab' }, PortalHeader: { skipLabel: 'Not this one', menuLabel: 'Not this one' }, PortalFooter: { externalLabel: 'Not this one' } } };
  const given = shallowRef<HawiyahTexts | undefined>(texts);
  await mount(() => h(PortalLayout, { brand: 'Portal', navigationLabel: 'Main', headerProps: { links: [{ label: 'Home', href: '/' }] }, footerProps: { groups: [{ title: 'More', links: [{ label: 'Terms', href: '/terms', external: true }] }] } }, () => 'Content'), { texts: given });
  expect(all('.hw-skip-link, .hw-portal-menu-toggle, .hw-portal-footer .hw-sr-only').map(part => part.textContent!.trim())).toEqual(['Skip to the service', 'Sections', 'new tab']);
  expect(warnings()).toEqual([]);
  given.value = undefined; await nextTick();
  const reports = warnings().map(message => message.match(/^Hawiyah: (\w+) requires "(\w+)"/)!.slice(1));
  for (const text of ['skipLabel', 'menuLabel', 'externalLabel']) expect(reports.find(report => report[1] === text)![0], text).toBe('PortalLayout');
});

it('[vue-provider-two-parts] speaks two languages in two parts of a page, and a part keeps what it does not replace', async () => {
  const parts = () => [h(Pagination, { label: 'Results', totalPages: 9, defaultPage: 5 }), h(DateFields, { label: 'Birth date', incompleteMessage: 'x', invalidMessage: 'x' })];
  await mount(() => [
    h('section', { id: 'first' }, parts()),
    h(HawiyahProvider, { texts: arabic, locale: 'ar-SA' }, () => h('section', { id: 'second', lang: 'ar', dir: 'rtl' }, [...parts(), h(Calendar, { label: 'Calendar', modelValue: '2026-03-15' })])),
  ], { texts: english, locale: 'en-GB', calendar: 'islamic-umalqura' });
  for (const [part, texts] of [['#first', english], ['#second', arabic]] as const) {
    expect(name(`${part} [data-hw-next]`)).toBe(texts.nextLabel);
    expect(name(`${part} [data-hw-page="5"]`)).toBe(texts.getPageLabel.replace('{page}', '5'));
    expect(all(`${part} .hw-date-fields-part .hw-label`).map(label => label.textContent)).toEqual([texts.dayLabel, texts.monthLabel, texts.yearLabel]);
  }
  expect(container.querySelector('#second .hw-calendar-heading [aria-live]')!.textContent).toBe(getCalendarMonth({ month: '2026-03-15', locale: 'ar-SA', calendar: 'islamic-umalqura', fixedWeeks: true }).label);
  expect(warnings()).toEqual([]);
});

it.each(['refs', 'getters', 'component'] as const)('[vue-provider-change] a change of the texts and the language reaches everything that is open, given as %s', async form => {
  const language = ref<'en' | 'ar'>('en'), texts = () => language.value === 'ar' ? arabic : english, locale = () => language.value === 'ar' ? 'ar-SA' : 'en-GB';
  const Page = defineComponent({ render: () => h('form', {}, [
    h(DatePicker, { label: 'Date', invalidMessage: 'Not a date', defaultValue: '2026-03-15' }), h(Combobox, { label: 'City', required: true, options, emptyMessage: 'Nothing found' }),
    h(MultiSelect, { label: 'Cities', required: true, options, emptyMessage: 'Nothing found' }), h(CheckboxGroup, { label: 'Days', required: true, options }),
    h(ToggleGroup, { label: 'Views', multiple: true, required: true, options }), h(TagInput, { label: 'Tags', required: true }),
    h(DateFields, { label: 'Birth date', required: true, incompleteMessage: 'x', invalidMessage: 'x' }), h(PasswordField, { label: 'Password', toggleVariant: 'text' }),
  ]) });
  const givenTexts = shallowRef<HawiyahTexts>(english), givenLocale = ref('en-GB');
  await mount(() => form === 'component' ? h(HawiyahProvider, { texts: texts(), locale: locale() }, () => h(Page)) : h(Page), form === 'component' ? undefined : form === 'refs' ? { texts: givenTexts, locale: givenLocale } : { texts, locale });
  container.querySelector<HTMLElement>('.hw-date-picker-trigger')!.click(); await nextTick(); await nextTick();
  const dialog = container.querySelector('dialog')!, day = container.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')!;
  expect(dialog.open).toBe(true); expect(document.activeElement).toBe(day);
  const messages = () => ['[role=combobox]', '.hw-multi-select input[type=search], .hw-multi-select input[type=text]', '.hw-checkbox-group input', '.hw-toggle-group input[type=checkbox]', '.hw-tag-input input', '.hw-date-fields input'].map(selector => container.querySelector<HTMLInputElement>(selector)!.validationMessage);
  const shown = (locale: string) => [getCalendarMonth({ month: '2026-03-15', locale, calendar: 'gregory', fixedWeeks: true }).label, formatCalendarDate('2026-03-15', { locale, calendar: 'gregory', dateStyle: 'full' })];
  const state = () => [container.querySelector('.hw-calendar-heading [aria-live]')!.textContent, container.querySelector('.hw-date-picker-value')!.textContent];
  expect(messages()).toEqual(Array(6).fill(english.requiredMessage)); expect(state()).toEqual(shown('en-GB'));
  language.value = 'ar'; givenTexts.value = arabic; givenLocale.value = 'ar-SA'; await nextTick();
  expect(container.querySelector('dialog')).toBe(dialog); expect(dialog.open).toBe(true); expect(document.activeElement).toBe(day);
  expect(name('dialog > header button')).toBe(arabic.closeLabel);
  expect(container.querySelector('dialog > header h2')!.textContent).toBe(arabic.calendarLabel);
  expect(all('.hw-calendar-switch label').map(label => label.textContent)).toEqual([arabic.gregorianLabel, arabic.hijriLabel]);
  expect([name('.hw-calendar-prev'), name('.hw-calendar-next')]).toEqual([arabic.previousLabel, arabic.nextLabel]);
  expect(all('.hw-calendar-toolbar button').map(button => button.textContent)).toEqual([arabic.previousLabel, arabic.nextLabel]);
  expect([name('.hw-password-toggle'), container.querySelector('.hw-password-toggle')!.textContent]).toEqual([arabic.showLabel, arabic.showLabel]);
  expect(messages()).toEqual(Array(6).fill(arabic.requiredMessage)); expect(state()).toEqual(shown('ar-SA'));
  expect(warnings()).toEqual([]);
});

it('[vue-provider-change] follows a reactive object of texts name by name', async () => {
  const texts = reactive<HawiyahTexts>({ ...english });
  await mount(() => h(Pagination, { label: 'Results', totalPages: 3 }), { texts });
  texts.nextLabel = arabic.nextLabel; await nextTick();
  expect([name('[data-hw-previous]'), name('[data-hw-next]')]).toEqual([english.previousLabel, arabic.nextLabel]);
});

it('[vue-provider-requests] keeps two requests that are rendered at the same time apart', async () => {
  const gate = () => { let open!: () => void; const wait = new Promise<void>(done => { open = done; }); return { wait, open }; };
  const request = (texts: HawiyahTexts, locale: string, wait: Promise<void>) => {
    const Late = defineComponent({ async setup() { await wait; return () => [h(Pagination, { label: 'p', totalPages: 3 }), h(Calendar, { label: 'c', modelValue: '2026-03-15' })]; } });
    return renderToString(createSSRApp({ render: () => h('main', {}, [h(Alert, { onDismiss: nothing }, () => 'a'), h(Late)]) }).use(createHawiyah({ texts, locale })));
  };
  const first = gate(), second = gate();
  const answers = Promise.all([request(english, 'en-GB', first.wait), request(arabic, 'ar-SA', second.wait)]);
  await new Promise(done => setTimeout(done, 10)); second.open(); await new Promise(done => setTimeout(done, 10)); first.open();
  const [one, two] = await answers;
  for (const [html, own, other, locale] of [[one, english, arabic, 'en-GB'], [two, arabic, english, 'ar-SA']] as const) {
    for (const key of ['closeLabel', 'nextLabel'] as const) { expect(html).toContain(`aria-label="${own[key]}"`); expect(html).not.toContain(`aria-label="${other[key]}"`); }
    expect(html).toContain(getCalendarMonth({ month: '2026-03-15', locale, calendar: 'gregory', fixedWeeks: true }).label);
  }
  expect(await renderToString(createSSRApp({ render: () => h(Alert, { onDismiss: nothing }, () => 'a') }))).not.toContain('aria-label="');
});

it('[vue-provider-missing] reports a text that is missing everywhere once, with the provider, and renders nothing for it', async () => {
  const file = { emptyMessage: 'From the file', title: 'From the file' } as HawiyahTexts;
  await mount(() => [h(Dialog, { title: 'Terms' }), h(Dialog, { title: 'Terms' }), h(loose(DataTable), { caption: 'Requests', columns: [], rows: [], emptyMessage: '' })], { texts: file, locale: 'en' });
  expect(all('dialog header button').map(button => button.hasAttribute('aria-label'))).toEqual([false, false]);
  expect(container.textContent).not.toContain('From the file');
  expect(warnings()).toEqual([
    'Hawiyah: Dialog requires "closeLabel". Hawiyah ships no built-in strings, so the application supplies this text, at the component or once in HawiyahProvider or createHawiyah; nothing is rendered in its place.',
    'Hawiyah: DataTable requires "emptyMessage". Hawiyah ships no built-in strings, so the application supplies this text; nothing is rendered in its place.',
  ]);
});

it('[vue-provider-template] fills a string with names in braces, at the component and in the provider', async () => {
  await mount(() => [
    h(TagInput, { label: 'Tags', defaultValue: ['Jeddah'] }), h(TagInput, { label: 'Tags', defaultValue: ['Abha'], getRemoveLabel: 'Delete {tag}' }),
    h(AppliedFilters, { label: 'Filters', items: [{ id: 'city', label: 'Riyadh' }], onRemove: nothing }),
    h(FileUploadList, { label: 'Files', files: [{ id: '1', name: 'plan.pdf', status: 'error' }], onRemove: nothing, onRetry: nothing }),
    h(NotificationList, { label: 'News', emptyMessage: 'x', items: [{ id: '1', title: 'Riyadh' }], onRead: nothing, onDismiss: nothing }),
    h(ToastRegion, { label: 'Messages', messages: [{ id: '1', message: 'Saved' }, { id: '2', title: 'Sent', message: 'Request 12' }], onDismiss: nothing }),
    h(TreeView, { label: 'Units', emptyMessage: 'None', items: [{ id: 'hr', label: 'People', children: [{ id: 'pay', label: 'Pay' }] }] }),
    h(SummaryList, { items: [{ id: 'name', term: 'full name', value: 'Sara', actions: [{ id: 'change', label: 'Change' }] }], onAction: nothing }),
    h(Rating, { label: 'Rating', count: 5 }),
    h(StepProgress, { label: 'Steps', items: options, activeIndex: 0, getProgressLabel: 'Step {position} of {total}', getNextLabel: 'Next: {label}' }),
    h(RangeSlider, { label: 'Price', lowerLabel: 'From', upperLabel: 'To', defaultValue: [10, 20], formatValue: (value: number) => `${value} SAR`, getRangeLabel: '{lower} to {upper}' }),
    h(Pagination, { label: 'Results', totalPages: 3 }),
  ], { texts: { ...english, getPageLabel: page => page === 1 ? 'First page' : `Page ${page.toFixed()}` } });
  expect(all('.hw-tag-input button').map(button => button.getAttribute('aria-label'))).toEqual(['Remove Jeddah', 'Delete Abha']);
  expect(name('.hw-applied-filters button')).toBe('Remove Riyadh');
  expect([name('[data-hw-retry]'), name('.hw-upload-list [data-hw-remove]')]).toEqual(['Try plan.pdf again', 'Remove plan.pdf']);
  expect(all('.hw-notification-list button').map(button => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['Mark Riyadh as read', 'Dismiss Riyadh']);
  expect(all('.hw-toast [data-hw-dismiss]').map(button => button.getAttribute('aria-label'))).toEqual(['Dismiss Saved', 'Dismiss Sent']);
  expect(name('.hw-tree-toggle')).toBe('Expand People');
  expect(all('.hw-summary-list button, .hw-summary-list a').map(action => action.getAttribute('aria-label'))).toEqual(['Change full name: Sara']);
  expect(all('.hw-rating input').map(input => input.getAttribute('aria-label')).slice(0, 2)).toEqual(['1 of 5', '2 of 5']);
  expect([container.querySelector('.hw-stepper-position')!.textContent, container.querySelector('.hw-stepper-next')!.textContent]).toEqual(['Step 1 of 2', 'Next: Second']);
  expect(container.querySelector('.hw-range-slider-value')!.textContent).toBe('10 SAR to 20 SAR');
  expect(all('[data-hw-page]').map(button => button.getAttribute('aria-label'))).toEqual(['First page', 'Page 2', 'Page 3']);
  expect(warnings()).toEqual([]);
});

it('[vue-provider-unknown-name] leaves a name that the text does not have as it is written and reports it once', async () => {
  await mount(() => h(Pagination, { label: 'Results', totalPages: 3 }), { texts: { ...english, getPageLabel: 'Page {page} of {pages}' } });
  expect(name('[data-hw-page="2"]')).toBe('Page 2 of {pages}');
  expect(warnings()).toEqual(['Hawiyah: Pagination has no value for {pages} in "getPageLabel", so it stays as written. The names of this text are {page}.']);
});

it('[vue-provider-parts] adds no part to a component, because only a text at the component does that', async () => {
  const file = { ...english, copyLabel: 'Copy', getSortLabel: 'Sort by {label}', getSelectedMessage: '{count} selected', getNextLabel: 'Next: {label}', getRangeLabel: '{lower} to {upper}' };
  await mount(() => [
    h(ConfirmationPanel, { title: 'Sent', referenceLabel: 'Number', reference: 'HW-12' }), h(DataTable, { caption: 'Requests', emptyMessage: 'x', columns: [{ key: 'name', label: 'Name', sortable: true }], rows: [{ name: 'a' }] }),
    h(FileDropzone, { label: 'Files' }), h(MultiSelect, { label: 'Cities', options, emptyMessage: 'x' }), h(StepProgress, { label: 'Steps', items: options, activeIndex: 0, getProgressLabel: 'Step {position} of {total}' }),
    h(RangeSlider, { label: 'Price', lowerLabel: 'From', upperLabel: 'To' }), h(Chip, { label: 'Riyadh' }),
  ], { texts: file, locale: 'en' });
  expect(container.querySelector('.hw-copy, .hw-multi-select-selected, .hw-file-dropzone [role=status], .hw-stepper-next, .hw-range-slider-value, .hw-chip button')).toBeNull();
  expect(container.querySelector('th button')!.hasAttribute('aria-label')).toBe(false);
  expect(warnings()).toEqual([]);
});

it('[vue-provider-locale] gives the language and the calendar to every component that has them, and one at the component comes first', async () => {
  const calendar = ref<'gregory' | 'islamic-umalqura'>('islamic-umalqura');
  await mount(() => [
    h(DataTable, { caption: 'Names', emptyMessage: 'x', columns: [{ key: 'name', label: 'Name' }], rows: [{ name: 'ز' }, { name: 'أ' }, { name: 'ب' }], sortKey: 'name' }),
    h(Calendar, { label: 'One', modelValue: '2026-03-15' }), h(Calendar, { label: 'Two', modelValue: '2026-03-15', calendar: 'gregory', locale: 'en-GB' }), h(Calendar, { id: 'early', label: 'Three', modelValue: '1900-01-01' }),
    h(DatePicker, { label: 'Date', invalidMessage: 'x', defaultValue: '2026-03-15' }), h(DatePicker, { label: 'Date', invalidMessage: 'x', defaultCalendar: 'gregory' }),
  ], { texts: english, locale: 'ar-SA', calendar });
  const month = (locale: string, system: 'gregory' | 'islamic-umalqura') => getCalendarMonth({ month: '2026-03-15', locale, calendar: system, fixedWeeks: true }).label;
  expect(all('tbody td').slice(0, 3).map(cell => cell.textContent)).toEqual(['أ', 'ب', 'ز']);
  expect(all('.hw-calendar-heading [aria-live]').slice(0, 2).map(heading => heading.textContent)).toEqual([month('ar-SA', 'islamic-umalqura'), month('en-GB', 'gregory')]);
  const systems = () => all('.hw-calendar-switch').map(group => group.dataset.calendar);
  expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  const early = () => container.querySelector('#early [role="status"]')!.textContent; expect(early()).toBe(english.unsupportedMessage);
  // The day that has the focus keeps it, although the other calendar shows it in another row.
  const day = (system: 'gregory' | 'islamic-umalqura', date = '2026-03-15') => formatCalendarDate(date, { locale: 'ar-SA', calendar: system, dateStyle: 'full' }), focused = () => document.activeElement!.getAttribute('aria-label');
  const focus = (label: string, part = '') => all(`${part} .hw-calendar-day`).find(button => button.getAttribute('aria-label') === label)!.focus();
  focus(day('islamic-umalqura'));
  calendar.value = 'gregory'; await nextTick(); expect(systems()).toEqual(['gregory', 'gregory']); expect(early()).toBe(''); expect(focused()).toBe(day('gregory'));
  // So does a day that is not in the month of the value there: the other calendar shows the month of that day.
  for (const part of ['.hw-calendar', '.hw-date-picker']) { focus(day('gregory', '2026-03-31'), part); calendar.value = 'islamic-umalqura'; await nextTick(); expect(focused(), part).toBe(day('islamic-umalqura', '2026-03-31')); calendar.value = 'gregory'; await nextTick(); }
  // The reader's own choice stays when the provider changes.
  container.querySelector<HTMLElement>('.hw-calendar-switch input[value="islamic-umalqura"]')!.click(); await nextTick(); expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  calendar.value = 'islamic-umalqura'; await nextTick(); calendar.value = 'gregory'; await nextTick(); expect(systems()).toEqual(['islamic-umalqura', 'gregory']);
  expect(warnings()).toEqual([]);
});

it('[vue-provider-alone] needs no text at the component for what the provider holds', async () => {
  await mount(() => [
    h(PortalLayout, { brand: 'Portal', navigationLabel: 'Main', footerProps: { groups: [{ title: 'More', links: [{ label: 'Terms', href: '/terms', external: true }] }] } }, () => 'Content'),
    h(Tabs, { label: 'Parts', items: [{ value: 'a', label: 'A', content: 'A' }] }), h(Combobox, { label: 'City', options, emptyMessage: 'x' }), h(Calendar, { label: 'c', calendar: 'islamic-umalqura' }),
  ], { texts: english, locale: 'en' });
  expect(container.querySelector('.hw-skip-link')!.textContent).toBe('Skip to content');
  expect(container.querySelector('.hw-portal-footer .hw-sr-only')!.textContent!.trim()).toBe('opens in a new window');
  expect(name('.hw-calendar-info-icon')).toBe('Supported dates');
  expect(warnings()).toEqual([]);
});
