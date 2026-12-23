// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { formatCalendarDate, formatNumber, getCalendarMonth, resetTextWarnings } from '@hawiyah/core';
import { createAppliedFilters, createCalendar, createCarousel, createDatePicker, createFileDropzone, createFilterPanel, createMultiSelect, createNavigationDrawer, createPagination, createPasswordField, createPortalHeader, createResultsView, createSearchField, createStepProgress, createTagInput, createToastRegion, enhance } from '../src/index.js';
import type { EnhanceOptions, HawiyahTexts } from '../src/index.js';
import { arabic, english } from '../../core/test/fixtures/common-texts.js';

const releases: (() => void)[] = []; let warn: ReturnType<typeof vi.spyOn>;
const start = (root: ParentNode, options?: EnhanceOptions) => { const release = enhance(root, options); releases.push(release); return release; };
const mount = (html: string) => { const main = document.createElement('main'); main.innerHTML = html; document.body.append(main); return main; };
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0]));
const names = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)].map(element => element.getAttribute('aria-label'));
const texts = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)].map(element => element.textContent!.trim());

beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
});
afterEach(() => { releases.splice(0).reverse().forEach(release => release()); document.body.replaceChildren(); vi.restoreAllMocks(); });

const pages = (attributes = '') => `<nav class="hw-pagination" data-hw="pagination" aria-label="Results" data-hw-total="400" data-hw-current="1" ${attributes}><div data-hw-pagination-items></div></nav>`;
const calendar = (attributes = '') => `<div class="hw-calendar" data-hw="calendar" aria-label="Calendar" ${attributes}></div>`;
const picker = (attributes = '') => `<div class="hw-date-picker" data-hw="date-picker" data-hw-invalid-message="Not a date" ${attributes}><label for="day">Date</label><div><input id="day" type="date" value="2026-03-15" data-hw-date-input><button type="button" data-hw-date-trigger></button></div><dialog data-hw-date-dialog><div data-hw-date-calendar></div></dialog></div>`;
const tags = (attributes = '') => `<div class="hw-tag-input" data-hw="tag-input" data-hw-value='["Jeddah"]' ${attributes}><ul data-hw-tags></ul><input class="hw-input" data-hw-tag-input aria-label="Tags"></div>`;
const month = (locale: string, system: 'gregory' | 'islamic-umalqura' = 'gregory') => getCalendarMonth({ month: '2026-03-15', locale, calendar: system, fixedWeeks: true }).label;

it('[vanilla-provider-order] takes the option or the attribute, then the text for the component, then the common one', () => {
  const root = mount(`${pages('data-hw-go-label="Open it"')}${pages()}${tags()}`);
  start(root, { texts: { ...english, components: { Pagination: { goLabel: 'Show', getPageLabel: 'Results page {page}' } } } });
  expect(texts(root, '[data-hw-jump-submit]')).toEqual(['Open it', 'Show']);
  expect(names(root, 'nav:last-of-type [data-hw-page="2"], [data-hw-remove-tag]')).toEqual(['Results page 2', 'Remove Jeddah']);
  expect(warnings()).toEqual([]);
});

it('[vanilla-provider-order] an empty option counts as not given, so the attribute comes next and then the common text', () => {
  const root = mount('<nav aria-label="Results" data-hw-go-label="Open it"><div data-hw-pagination-items></div></nav>'); start(root, { texts: english });
  const controller = createPagination(root.querySelector('nav')!, { totalPages: 400, goLabel: '', jumpLabel: '' });
  expect([texts(root, '[data-hw-jump-submit]')[0], texts(root, '.hw-pagination-jump label')[0]]).toEqual(['Open it', english.jumpLabel]); controller.destroy();
});

it('[vanilla-provider-order] an empty option leaves the words of the markup, also where a controller reads these itself', () => {
  const root = mount(`<div id="password"><input type="password" data-hw-password-input><button data-hw-password-toggle data-hw-hide-label="Hide it">Show it</button></div>
    <div id="search"><input data-hw-search-input><button data-hw-search-clear>Clear it</button></div>
    <div id="files" data-hw-selected-message="{count} chosen" data-hw-unsupported-drop-message="Choose a file"><input type="file" data-hw-file-input><p data-hw-file-status></p></div>
    <dialog id="drawer" aria-label="Menu"><nav class="hw-navigation-drawer-nav" aria-label="Services"></nav></dialog>
    <header id="portal" data-hw-brand-label="Attribute"><a class="hw-portal-brand" href="/" aria-label="Home">B</a><button data-hw-portal-toggle>Menu</button><nav data-hw-portal-navigation aria-label="Main"></nav></header>
    <div id="toasts" data-hw-label="Attribute" aria-label="News"></div>`);
  start(root, { texts: english }); const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!, name = (selector: string) => find(selector).getAttribute('aria-label');
  const password = createPasswordField(find('#password'), { showLabel: '', hideLabel: '' }), shown = name('#password button'); password.toggle();
  const own = [password, createSearchField(find('#search'), { clearLabel: '' }), createFileDropzone(find('#files'), { getSelectedMessage: '' }), createNavigationDrawer(find('#drawer'), { navigationLabel: '' }), createPortalHeader(find('#portal'), { brandLabel: '' }), createToastRegion(find('#toasts'), { label: '' })];
  expect([shown, name('#password button'), name('#search button'), name('#drawer nav'), name('#portal a'), name('#toasts'), ...warnings()]).toEqual(['Show it', 'Hide it', 'Clear it', 'Services', 'Home', 'News']);
  own.forEach(controller => controller.destroy());
});

it('[vanilla-provider-direct] serves a controller that the application created itself, under its own name', () => {
  const root = mount('<nav aria-label="Results"><div data-hw-pagination-items></div></nav>'), nav = root.querySelector('nav')!;
  start(root, { texts: { ...english, components: { Pagination: { getPageLabel: 'Results page {page}' } } } });
  const own = createPagination(nav, { totalPages: 3, page: 2 }); expect(names(nav, '[data-hw-page]')).toEqual(['Results page 1', 'Results page 2', 'Results page 3']); own.destroy();
  const option = createPagination(nav, { totalPages: 3, getPageLabel: 'Leaf {page}' }); expect(names(nav, '[data-hw-page]')).toEqual(['Leaf 1', 'Leaf 2', 'Leaf 3']);
  start(root, { texts: arabic }); expect(names(nav, '[data-hw-page]')).toEqual(['Leaf 1', 'Leaf 2', 'Leaf 3']); option.destroy();
  expect(warnings()).toEqual([]);
});

it('[vanilla-provider-owner] reads and reports the texts of the calendar in a date field under the date field', () => {
  const root = mount(picker('data-hw-locale="en-GB"'));
  const release = start(root, { texts: { ...english, components: { DatePicker: { previousLabel: 'Earlier month' }, Calendar: { previousLabel: 'Not this one' } } } });
  expect(names(root, '.hw-calendar-prev')).toEqual(['Earlier month']); expect(warnings()).toEqual([]); release();
  start(root);
  const reports = warnings().map(message => message.match(/^Hawiyah: (\w+) requires "(\w+)"/)!.slice(1).join('.'));
  expect([...new Set(reports)].sort()).toEqual(['calendarLabel', 'calendarSystemLabel', 'gregorianLabel', 'hijriLabel', 'nextLabel', 'openLabel', 'previousLabel', 'rangeLabel', 'unsupportedMessage'].map(name => `DatePicker.${name}`));
});

it('[vanilla-provider-owner] reads and reports the skip link of a portal header under the header, and another one under its own name', () => {
  const root = mount('<header data-hw="portal-header" data-hw-navigation-label="Main"><div><a class="hw-skip-link" href="#x"></a></div><button data-hw-portal-toggle>Menu</button><nav data-hw-portal-navigation></nav></header><a data-hw="skip-link" href="#x"></a>');
  const release = start(root, { texts: { ...english, components: { PortalHeader: { skipLabel: 'Skip to the service' } } } });
  expect(texts(root, 'a')).toEqual(['Skip to the service', english.skipLabel]); expect(warnings()).toEqual([]); release();
  start(root); expect(warnings().map(message => message.match(/^Hawiyah: (\w+) requires "(\w+)"/)!.slice(1).join('.'))).toEqual(['PortalHeader.skipLabel', 'SkipLink.skipLabel']);
});

it('[vanilla-provider-two-parts] speaks two languages in two parts of a page, whichever part comes first', () => {
  for (const inner of ['first', 'last']) {
    const root = mount(`${calendar('data-hw-value="2026-03-15"')}${pages()}<section lang="ar" dir="rtl">${calendar('data-hw-value="2026-03-15"')}${pages()}</section>`), section = root.querySelector('section')!;
    const part = () => start(section, { texts: arabic, locale: 'ar-SA' });
    if (inner === 'first') part(); start(root, { texts: english, locale: 'en-GB', calendar: 'islamic-umalqura' }); if (inner === 'last') part();
    expect(names(root, '.hw-calendar-next')).toEqual([english.nextLabel, arabic.nextLabel]);
    expect(texts(root, '[data-hw-jump-submit]')).toEqual([english.goLabel, arabic.goLabel]);
    // The part keeps the calendar that it does not replace.
    expect(texts(root, '.hw-calendar h3')).toEqual([month('en-GB', 'islamic-umalqura'), month('ar-SA', 'islamic-umalqura')]);
    expect(warnings()).toEqual([]);
  }
});

const everything = `<form>${picker()}
  <div class="hw-combobox" data-hw="combobox" id="city"><input class="hw-input" required data-hw-combobox-input aria-label="City"><ul data-hw-combobox-list><li data-hw-value="a">First</li><li data-hw-value="b">Second</li></ul></div>
  <div class="hw-multi-select" data-hw="multi-select" data-hw-required="true"><input class="hw-input" data-hw-multiselect-search aria-label="Cities"><label data-hw-option><input type="checkbox" value="a">First</label></div>
  <fieldset data-hw="checkbox-group" data-hw-required="true"><legend>Days</legend><label><input type="checkbox" value="sun">Sunday</label></fieldset>
  <div data-hw="toggle-group" data-hw-multiple="true" data-hw-required="true"><button data-hw-value="a">List</button></div>
  <div class="hw-tag-input" data-hw="tag-input"><ul data-hw-tags></ul><input class="hw-input" required data-hw-tag-input aria-label="Tags"></div>
  <fieldset data-hw="date-fields" data-hw-required="true" data-hw-incomplete-message="x" data-hw-invalid-message="x"><legend>Birth date</legend><input data-hw-part="day"><input data-hw-part="month"><input data-hw-part="year"></fieldset>
  <div data-hw="password-field"><input type="password" data-hw-password-input aria-label="Password"><button data-hw-password-toggle data-hw-toggle-variant="text"></button></div></form>`;
const messages = (root: ParentNode) => ['[data-hw-combobox-input]', '[data-hw-multiselect-search]', '[data-hw="checkbox-group"] input', '[data-hw="toggle-group"] input', '[data-hw-tag-input]', '[data-hw-part="day"]'].map(selector => root.querySelector<HTMLInputElement>(selector)!.validationMessage);

it('[vanilla-provider-change] a second enhance with another language reaches everything that is open', () => {
  const root = mount(everything), first = start(root, { texts: english, locale: 'en-GB' }), dialog = root.querySelector('dialog')!;
  root.querySelector<HTMLElement>('[data-hw-date-trigger]')!.click();
  const city = root.querySelector<HTMLInputElement>('[data-hw-combobox-input]')!; city.value = 'fir'; city.dispatchEvent(new Event('input', { bubbles: true }));
  const state = () => [root.querySelector('.hw-calendar-heading h3')!.textContent, root.querySelector('.hw-date-picker-value')!.textContent, root.querySelector<HTMLInputElement>('[data-hw-date-input]')!.value];
  const shown = (locale: string) => [month(locale), ...(['full', 'medium'] as const).map(dateStyle => formatCalendarDate('2026-03-15', { locale, calendar: 'gregory', dateStyle }))];
  const day = root.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')!; day.focus();
  expect(dialog.open).toBe(true); expect(day.dataset.hwDate).toBe('2026-03-15'); expect(state()).toEqual(shown('en-GB')); expect(messages(root)).toEqual(Array(6).fill(english.requiredMessage));
  expect(root.querySelector('[data-hw-combobox-status]')!.textContent).toBe('1 results');
  start(root, { texts: arabic, locale: 'ar-SA' }); first();
  expect(dialog.open).toBe(true); expect((document.activeElement as HTMLElement).dataset.hwDate).toBe('2026-03-15'); expect(root.contains(document.activeElement)).toBe(true);
  expect(names(root, 'dialog, [data-hw-date-calendar], [data-hw-date-trigger], .hw-calendar-switch, .hw-calendar-prev, .hw-calendar-next')).toEqual([arabic.openLabel, arabic.calendarLabel, arabic.calendarSystemLabel, arabic.calendarLabel, arabic.previousLabel, arabic.nextLabel]);
  expect(texts(root, '.hw-calendar-switch label')).toEqual([arabic.gregorianLabel, arabic.hijriLabel]);
  expect(names(root, '[data-hw-part]')).toEqual([arabic.dayLabel, arabic.monthLabel, arabic.yearLabel]);
  expect(texts(root, '[data-hw-password-toggle]')).toEqual([arabic.showLabel]);
  expect(root.querySelector('[data-hw-combobox-status]')!.textContent).toBe(arabic.getResultsMessage.replace('{count}', '1')); expect(root.querySelector<HTMLElement>('[data-hw-combobox-list]')!.hidden).toBe(false); expect(city.value).toBe('fir');
  expect(state()).toEqual(shown('ar-SA')); expect(messages(root)).toEqual(Array(6).fill(arabic.requiredMessage));
  expect(warnings()).toEqual([]);
});

it('[vanilla-provider-change] writes the texts of what is shown again without drawing it anew', () => {
  const root = mount(`${pages()}<ol class="hw-stepper" data-hw="stepper" aria-label="Steps"><li class="hw-step"><span>One</span></li><li class="hw-step" aria-current="step"><span>Two</span></li><li class="hw-step"><span>Three</span></li></ol>
    <div data-hw="search-field" data-hw-suggestions='["Riyadh"]'><input data-hw-search-input aria-label="Search"><button data-hw-search-clear></button></div>
    <span class="hw-copy" data-hw="copy-button" data-hw-text="1" aria-label="x"><button>Copy</button><span class="hw-copy-message"></span></span>
    <div data-hw="file-dropzone" data-hw-max-size="1"><input type="file" data-hw-file-input></div>
    <section class="hw-carousel" data-hw="carousel" aria-label="News" data-hw-empty-label="x"><article data-hw-slide>One</article><article data-hw-slide>Two</article></section>
    <div class="hw-tabs" data-hw="tabs"><div role="tablist" aria-label="Parts"><button role="tab" aria-controls="part">A</button></div><div id="part">A</div></div>
    <header data-hw="portal-header" data-hw-navigation-label="Main"><button data-hw-portal-toggle></button><nav data-hw-portal-navigation></nav></header><a data-hw="skip-link" href="#part"></a>
    <ul data-hw="tree-view" aria-label="Units"><li role="treeitem" data-hw-value="hr"><button data-hw-tree-toggle></button><span data-hw-tree-label>People</span></li><li role="treeitem" aria-level="2" data-hw-value="pay"><span data-hw-tree-label>Pay</span></li></ul>
    <div data-hw="toast-region" aria-label="Messages"><div data-hw-toast="1"><strong>Saved</strong><button data-hw-dismiss></button></div></div>
    <dl class="hw-summary-list" data-hw="summary-list"><div class="hw-summary-row"><dt class="hw-summary-term">name</dt><dd class="hw-summary-value">Sara</dd><dd class="hw-summary-actions"><a href="/name">Change</a></dd></div></dl>`);
  const first = start(root, { texts: english, locale: 'en' }), gap = root.querySelector<HTMLDetailsElement>('details.hw-pagination-gap')!, jump = root.querySelector<HTMLInputElement>('[data-hw-jump-input]')!;
  gap.open = true; jump.value = '27'; jump.focus();
  const file = root.querySelector<HTMLInputElement>('[data-hw-file-input]')!; Object.defineProperty(file, 'files', { configurable: true, value: [new File(['large'], 'plan.pdf')] }); file.dispatchEvent(new Event('change', { bubbles: true }));
  const words = (common: typeof english | typeof arabic) => {
    const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, name: string) => values[name]!);
    return [common.goLabel, common.jumpLabel, fill(common.getPageLabel, { page: '1' }), fill(common.getGapLabel, { start: '6', end: '399' }), common.completeLabel, common.upcomingLabel, common.clearLabel, fill(common.getRejectedMessage, { count: '1' }), fill(common.getSlideLabel, { position: '1', total: '2' }),
      common.overflowLabel, common.menuLabel, common.skipLabel, fill(common.getExpandLabel, { label: 'People' }), fill(common.getDismissLabel, { title: 'Saved' }), fill(common.getActionLabel, { label: 'Change', term: 'name', value: 'Sara' })];
  };
  const read = () => [texts(root, '[data-hw-jump-submit]')[0], texts(root, '.hw-pagination-jump label')[0], names(root, '[data-hw-page="1"]')[0], names(root, 'details.hw-pagination-gap > summary')[0], ...texts(root, '[data-hw-step-status]'), names(root, '[data-hw-search-clear]')[0], texts(root, '.hw-error')[0], names(root, '[data-hw-slide]')[0],
    names(root, '.hw-tab-overflow-trigger')[0], names(root, '[data-hw-portal-toggle]')[0], texts(root, '[data-hw="skip-link"]')[0], names(root, '[data-hw-tree-toggle]')[0], names(root, '[data-hw-dismiss]')[0], names(root, '.hw-summary-actions a')[0]];
  expect(read()).toEqual(words(english));
  const second = start(root, { texts: arabic, locale: 'ar' }); first();
  expect(read()).toEqual(words(arabic));
  expect(root.querySelector('details.hw-pagination-gap')).toBe(gap); expect(gap.open).toBe(true); expect([jump.isConnected, jump.value, document.activeElement === jump]).toEqual([true, '27', true]);
  expect(warnings()).toEqual([]);
  // The last release puts the markup back.
  second(); expect([texts(root, '[data-hw="skip-link"]')[0], names(root, '[data-hw-portal-toggle]')[0], root.querySelector('.hw-error, [data-hw-step-status]')]).toEqual(['', null, null]);
});

it('[vanilla-provider-change] the values of the application are written again too: filters, results and steps', () => {
  const root = mount(`<form class="hw-filter-panel" aria-label="Filters"><button class="hw-filter-panel-toggle">Filters</button><div class="hw-filter-panel-content"></div></form><div class="hw-applied-filters" aria-label="In use"></div>
    <section class="hw-results"><h2 class="hw-results-title">Results</h2><p class="hw-results-status"></p><div class="hw-results-content"></div></section>
    <div class="hw-stepper-responsive"><ol class="hw-stepper"><li class="hw-step" data-hw-value="a">One</li><li class="hw-step" data-hw-value="b">Two</li></ol><div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div></div>
    <div class="hw-multi-select"><input data-hw-multiselect-search aria-label="Cities"><label data-hw-option><input type="checkbox" value="a">First</label></div>`);
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const first = start(root, { texts: { ...english, components: { ResultsView: { loadingMessage: 'Fetching the requests' } } } });
  const panel = createFilterPanel(find('form') as HTMLFormElement, { activeCount: 2 }), applied = createAppliedFilters(find('.hw-applied-filters'), { items: [{ id: 'city', label: 'Riyadh' }], onRemove: () => undefined });
  const results = createResultsView(find('.hw-results'), { status: 'loading' }), steps = createStepProgress(find('.hw-stepper-responsive'), { activeIndex: 1, label: 'Steps', getProgressLabel: 'Step {position} of {total}' }), cities = createMultiSelect(find('.hw-multi-select'));
  const search = find('[data-hw-multiselect-search]') as HTMLInputElement; search.value = 'fir'; search.dispatchEvent(new Event('input', { bubbles: true }));
  const read = () => [texts(root, '.hw-filter-panel-count')[0], names(root, '.hw-chip button')[0], texts(root, '.hw-results-status')[0], texts(root, '[data-hw-step-status]')[0], texts(root, '.hw-stepper-position')[0], texts(root, '[data-hw-status]')[0]];
  expect(read()).toEqual(['2 active', 'Remove Riyadh', 'Fetching the requests', english.completeLabel, 'Step 2 of 2', '1 results']);
  start(root, { texts: arabic }); first();
  expect(read()).toEqual([arabic.getActiveMessage.replace('{count}', '2'), arabic.getRemoveLabel.replace('{label}', 'Riyadh'), arabic.loadingMessage, arabic.completeLabel, 'Step 2 of 2', arabic.getResultsMessage.replace('{count}', '1')]);
  expect(warnings()).toEqual([]);
  for (const controller of [panel, applied, results, steps, cities]) controller.destroy();
});

it('[vanilla-provider-change] sorts a table by the new language and leaves rows alone that stay in order', () => {
  const root = mount('<table data-hw="data-table"><thead><tr><th data-hw-key="name"><button data-hw-sort="name">Name</button></th></tr></thead><tbody><tr><td>Zebra</td></tr><tr><td>Ähre</td></tr><tr><td>Apfel</td></tr></tbody></table>');
  const first = start(root, { locale: 'sv' }), rows = () => texts(root, 'tbody td'); root.querySelector<HTMLElement>('[data-hw-sort]')!.click();
  expect(rows()).toEqual(['Apfel', 'Zebra', 'Ähre']);
  const changes = vi.fn(); root.addEventListener('hw:change', changes); const second = start(root, { locale: 'de' }); first();
  expect(rows()).toEqual(['Ähre', 'Apfel', 'Zebra']); expect(changes).not.toHaveBeenCalled();
  const moved = vi.spyOn(root.querySelector('tbody')!, 'append'); start(root, { locale: 'de-AT' }); second(); expect(rows()).toEqual(['Ähre', 'Apfel', 'Zebra']); expect(moved).not.toHaveBeenCalled();
});

it('[vanilla-provider-late] a language that comes after the page draws the calendar that waited for it', () => {
  const root = mount(`${calendar('data-hw-value="2026-03-15"')}${picker()}`), first = start(root), changes = vi.fn();
  expect(texts(root, '.hw-calendar h3, [data-hw-date-calendar] h3')).toEqual([]); expect(warnings().filter(message => message.includes('"locale"'))).toHaveLength(2);
  root.addEventListener('hw:change', changes); start(root, { texts: english, locale: 'en-GB', calendar: 'islamic-umalqura' }); first();
  expect(texts(root, '.hw-calendar h3, [data-hw-date-calendar] h3')).toEqual([month('en-GB', 'islamic-umalqura'), month('en-GB', 'islamic-umalqura')]); expect(changes).not.toHaveBeenCalled();
  expect(root.querySelector<HTMLInputElement>('.hw-calendar-switch input:checked')!.value).toBe('islamic-umalqura');
  root.querySelector<HTMLElement>('[data-hw-date-trigger]')!.click(); expect((document.activeElement as HTMLElement).dataset.hwDate).toBe('2026-03-15');
});

it('[vanilla-provider-release] the settings end with their enhance, and the ones around it count again', () => {
  const root = mount(`<section>${pages()}</section>`), section = root.querySelector('section')!, page = () => names(root, '[data-hw-page="1"]')[0];
  start(root, { texts: english }); const part = start(section, { texts: arabic }), again = start(section);
  expect(page()).toBe(arabic.getPageLabel.replace('{page}', '1')); again(); expect(page()).toBe(arabic.getPageLabel.replace('{page}', '1'));
  part(); expect(page()).toBe('Page 1'); expect(warnings()).toEqual([]);
});

it('[vanilla-provider-release] nothing of a text stays that its enhance took away', () => {
  const root = mount(`<header data-hw="portal-header" data-hw-navigation-label="Main"><a class="hw-skip-link" href="#x"> </a><button data-hw-portal-toggle></button><nav data-hw-portal-navigation></nav></header>${picker('data-hw-locale="en"')}${tags()}<div data-hw="search-field"><input data-hw-search-input aria-label="Search"><button data-hw-search-clear></button></div>`);
  const release = start(root, { texts: Object.fromEntries(Object.keys(english).map(name => [name, `given:${name}`])) }); start(root);
  expect(texts(root, '.hw-skip-link')).toEqual(['given:skipLabel']); expect(root.innerHTML.match(/given:\w+/g)!.length).toBeGreaterThan(10);
  release(); expect(root.innerHTML.match(/given:\w+/g)).toBeNull();
});

it('[vanilla-provider-fragment] a fragment that was enhanced before it entered the page keeps its texts there', () => {
  const template = document.createElement('template'); template.innerHTML = pages(); const fragment = template.content.cloneNode(true) as DocumentFragment;
  start(fragment, { texts: english }); document.body.append(fragment);
  const nav = document.querySelector('nav')!; nav.querySelector<HTMLElement>('[data-hw-page="2"]')!.click();
  expect(names(nav, '[data-hw-page="2"], [data-hw-page="3"]')).toEqual(['Page 2', 'Page 3']); expect(warnings()).toEqual([]);
});

it('[vanilla-provider-missing] reports a text that is missing everywhere once, with enhance, and renders nothing for it', () => {
  const root = mount(`${pages()}${pages()}<ol class="hw-stepper" data-hw="stepper"></ol>`);
  start(root, { texts: { ...english, getPageLabel: undefined, label: 'From the file' } as HawiyahTexts });
  expect(names(root, '[data-hw-page]').every(name => name === null)).toBe(true); expect(root.querySelector('ol')!.hasAttribute('aria-label')).toBe(false);
  expect(warnings()).toEqual([
    'Hawiyah: Pagination requires "getPageLabel". Hawiyah ships no built-in strings, so the application supplies this text, at the component or once in enhance; nothing is rendered in its place.',
    'Hawiyah: Stepper requires "label". Hawiyah ships no built-in strings, so the application supplies this text; nothing is rendered in its place.',
  ]);
});

it('[vanilla-provider-template] fills a string with names in braces, as an option, as an attribute and in enhance', () => {
  const root = mount(`${tags()}${tags('data-hw-remove-label="Delete {tag}"')}<div id="own"><ul data-hw-tags></ul><input data-hw-tag-input aria-label="Tags"></div><section class="hw-carousel" aria-label="News" data-hw-empty-label="x"><article data-hw-slide>One</article></section>${pages()}`);
  start(root, { texts: { ...english, getPageLabel: page => page === 1 ? 'First page' : `Page ${page.toFixed()}` } });
  const own = createTagInput(root.querySelector('#own')!, { value: ['Abha'], getRemoveLabel: 'Drop {label}' }), carousel = createCarousel(root.querySelector('.hw-carousel')!, { getSlideLabel: 'News {position} of {total}' });
  expect(names(root, '[data-hw-remove-tag]')).toEqual(['Remove Jeddah', 'Delete Jeddah', 'Drop Abha']); expect(names(root, '[data-hw-slide]')).toEqual(['News 1 of 1']);
  expect(names(root, '[data-hw-page="1"], [data-hw-page="2"]')).toEqual(['First page', 'Page 2']);
  expect(warnings()).toEqual([]); own.destroy(); carousel.destroy();
});

it('[vanilla-provider-unknown-name] leaves a name that the text does not have as it is written and reports it once', () => {
  const root = mount(pages()); start(root, { texts: { ...english, getPageLabel: 'Page {page} of {pages}' } });
  expect(names(root, '[data-hw-page="2"]')).toEqual(['Page 2 of {pages}']);
  expect(warnings()).toEqual(['Hawiyah: Pagination has no value for {pages} in "getPageLabel", so it stays as written. The names of this text are {page}.']);
});

it('[vanilla-provider-markup] what the markup says stays, and nothing is added that only a text of the component adds', () => {
  const root = mount(`<div data-hw="search-field"><input data-hw-search-input aria-label="Search"><button data-hw-search-clear>Empty the field</button></div>
    <div data-hw="password-field"><input type="password" data-hw-password-input aria-label="Password"><button data-hw-password-toggle>Reveal</button></div>
    <ul data-hw="tree-view" aria-label="Units"><li role="treeitem" data-hw-value="hr"><button data-hw-tree-toggle aria-label="Branches"></button><span data-hw-tree-label>People</span></li><li role="treeitem" aria-level="2" data-hw-value="pay"><span data-hw-tree-label>Pay</span></li></ul>
    <section class="hw-results" data-hw="results-view" data-status="loading"><h2 class="hw-results-title">Results</h2><p class="hw-results-status">Getting the list</p><div class="hw-results-content"></div></section>
    <a data-hw="skip-link" href="#x">To the list</a><div class="hw-multi-select" data-hw="multi-select"><input data-hw-multiselect-search aria-label="Cities"><label data-hw-option><input type="checkbox" value="a">First</label><p data-hw-selected-status></p></div>`);
  start(root, { texts: { ...english, getSelectedMessage: '{count} selected' } as HawiyahTexts }); start(root, { texts: arabic });
  expect([names(root, '[data-hw-search-clear]')[0], names(root, '[data-hw-password-toggle]')[0], names(root, '[data-hw-tree-toggle]')[0], texts(root, '.hw-results-status')[0], texts(root, '[data-hw="skip-link"]')[0], texts(root, '[data-hw-selected-status]')[0]]).toEqual(['Empty the field', 'Reveal', 'Branches', 'Getting the list', 'To the list', '']);
  expect(warnings()).toEqual([]);
});

it('[vanilla-provider-locale] gives the language and the calendar to every controller, and one at the component comes first', () => {
  const fields = (attributes = '') => `<fieldset data-hw="date-fields" data-hw-value="2026-03-15" data-hw-incomplete-message="x" data-hw-invalid-message="x" ${attributes}><legend>Date</legend><input data-hw-part="day"><input data-hw-part="month"><input data-hw-part="year"></fieldset>`;
  const root = mount(`${calendar('data-hw-value="2026-03-15"')}${calendar('data-hw-value="2026-03-15" data-hw-calendar="gregory" data-hw-locale="en-GB"')}${calendar('id="early" data-hw-value="1900-01-01"')}${picker()}${fields()}${fields('data-hw-calendar="gregory"')}
    <div data-hw="range-slider" data-hw-range-label="{lower} to {upper}"><div class="hw-range-slider-track"><input type="range" max="5000" data-hw-lower value="1000" aria-label="From"><input type="range" max="5000" data-hw-upper value="2000" aria-label="To"></div><output data-hw-range-output></output></div>`);
  const give = (system: 'gregory' | 'islamic-umalqura') => ({ texts: english, locale: 'ar-SA', calendar: system });
  const first = start(root, give('islamic-umalqura')), years = () => [...root.querySelectorAll<HTMLInputElement>('[data-hw-part="year"]')].map(input => input.value), system = () => root.querySelector<HTMLElement>('.hw-calendar-switch')!.dataset.calendar;
  expect(texts(root, '[data-hw="calendar"] h3').slice(0, 2)).toEqual([month('ar-SA', 'islamic-umalqura'), month('en-GB')]);
  const early = () => root.querySelector('#early [role="status"]')?.textContent ?? ''; expect(early()).toBe(english.unsupportedMessage);
  // The day that has the focus keeps it, although the other calendar shows it in another row.
  const day = (system: 'gregory' | 'islamic-umalqura', date = '2026-03-15') => formatCalendarDate(date, { locale: 'ar-SA', calendar: system, dateStyle: 'full' }), focused = () => document.activeElement!.getAttribute('aria-label');
  root.querySelector<HTMLElement>('[data-hw-date="2026-03-15"]')!.focus(); expect(focused()).toBe(day('islamic-umalqura'));
  expect(years()).toEqual(['1447', '2026']); expect(system()).toBe('islamic-umalqura'); expect(texts(root, '[data-hw-range-output]')).toEqual([[1000, 2000].map(value => formatNumber(value, { locale: 'ar-SA' })).join(' to ')]);
  let last = start(root, give('gregory')); first(); expect(years()).toEqual(['2026', '2026']); expect(system()).toBe('gregory'); expect(early()).toBe(''); expect(focused()).toBe(day('gregory'));
  const change = (calendar: 'gregory' | 'islamic-umalqura') => { const next = start(root, give(calendar)); last(); last = next; };
  // So does a day that is not in the month of the value there: the other calendar shows the month of that day.
  for (const part of ['.hw-calendar', '.hw-date-picker']) { root.querySelector<HTMLElement>(`${part} [data-hw-date="2026-03-31"]`)!.focus(); change('islamic-umalqura'); expect(focused(), part).toBe(day('islamic-umalqura', '2026-03-31')); change('gregory'); }
  // The reader's own choice stays when the calendar of the page changes.
  root.querySelector<HTMLElement>('.hw-calendar-switch input[value="islamic-umalqura"]')!.click(); expect(system()).toBe('islamic-umalqura');
  change('islamic-umalqura'); change('gregory'); expect(system()).toBe('islamic-umalqura');
  expect(warnings()).toEqual([]);
});

it('[vanilla-provider-locale] hands its value to a calendar and a date field that the application created itself', () => {
  const root = mount(`<div class="hw-calendar" aria-label="Calendar"></div>${picker().replace(' data-hw="date-picker"', '')}`), first = start(root, { texts: english, locale: 'en-GB' });
  const one = createCalendar(root.querySelector('.hw-calendar')!, { value: '2026-03-15', getDayLabel: 'Day {value}' }), two = createDatePicker(root.querySelector('.hw-date-picker')!, { getDayLabel: value => `Choose ${value}` });
  expect(names(root, '[data-hw-date="2026-03-15"]')).toEqual(['Day 2026-03-15', 'Choose 2026-03-15']);
  one.setValue('2026-04-02'); start(root, { texts: arabic, locale: 'ar-SA' }); first();
  expect([one.value, two.value]).toEqual(['2026-04-02', '2026-03-15']); expect(texts(root, '.hw-calendar h3')[0]).toBe(getCalendarMonth({ month: '2026-04-02', locale: 'ar-SA', calendar: 'gregory', fixedWeeks: true }).label); expect(names(root, '.hw-calendar-next')).toEqual([arabic.nextLabel, arabic.nextLabel]);
  one.destroy(); two.destroy(); expect(root.querySelector('.hw-calendar')!.childElementCount).toBe(0);
});
