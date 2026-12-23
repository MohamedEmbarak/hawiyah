// @vitest-environment jsdom
// Every component with the common texts that it shows, below a provider whose text for the component is not the common one.
// The first look has to find exactly these texts, all from `components`; the second look, after a change of the provider,
// the new common ones in the same places and the focus where it was. A new component gets a row in each adapter.
// The visible text of an action is part of its name, so its row uses the name of the text for it.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import * as H from '../src/index.js';
import { english } from '../../core/test/fixtures/common-texts.js';

let warn: ReturnType<typeof vi.spyOn>; const ends: (() => void)[] = [];
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
});
afterEach(() => { ends.splice(0).reverse().forEach(end => end()); document.body.replaceChildren(); warn.mockRestore(); });
let container: HTMLElement; const names = Object.keys(english);
const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const picker = (value: string, more = '') => `<div class="hw-date-picker" data-hw="date-picker" data-hw-invalid-message="Not a date" ${more}><label for="day">Date</label><div><input id="day" type="date" value="${value}" data-hw-date-input><button type="button" data-hw-date-trigger></button></div><dialog data-hw-date-dialog><div data-hw-date-calendar></div></dialog></div>`;
const fields = (more: string) => `<fieldset data-hw="date-fields" data-hw-incomplete-message="x" data-hw-invalid-message="x" ${more}><legend>Date</legend><input data-hw-part="day"><input data-hw-part="month"><input data-hw-part="year"></fieldset>`;
const tree = (more = '') => `<ul data-hw="tree-view" aria-label="Units"><li role="treeitem" data-hw-value="hr" ${more}><button data-hw-tree-toggle></button><span data-hw-tree-label>People</span></li><li role="treeitem" aria-level="2" data-hw-value="pay"><span data-hw-tree-label>Pay</span></li></ul>`;
const rows: [component: string, expected: string[], html: string, step?: () => Promise<void> | void][] = [
  ['AppliedFilters', ['getRemoveLabel'], `<div class="hw-applied-filters" aria-label="f"></div>`, () => { ends.push(controller(H.createAppliedFilters(find('.hw-applied-filters'), { items: [{ id: '1', label: 'City' }], onRemove: () => undefined }))); }],
  ['Calendar', ['previousLabel', 'nextLabel', 'supportedRangeLabel', 'unsupportedMessage'], `<div class="hw-calendar" data-hw="calendar" aria-label="c" data-hw-value="1850-01-01" data-hw-calendar="islamic-umalqura"></div>`],
  ['Calendar', ['previousLabel', 'nextLabel', 'yearLabel', 'loadingMessage'], `<div class="hw-calendar" data-hw="calendar" aria-label="c" data-hw-month-label="m" data-hw-value="2026-03-15" data-hw-loading="true"></div>`],
  ['Calendar', ['previousLabel', 'nextLabel', 'unavailableMessage'], `<div class="hw-calendar" data-hw="calendar" aria-label="c" data-hw-value="2026-03-15" data-hw-disabled-dates="2026-03-16"></div>`, () => { find('[data-date="2026-03-16"]').click(); collect(); }],
  ['RangeCalendar', ['previousLabel', 'nextLabel', 'supportedRangeLabel', 'unsupportedMessage'], `<div class="hw-calendar hw-range-calendar" data-hw="range-calendar" aria-label="c" data-hw-start-message="s" data-hw-start="1850-01-01" data-hw-end="1850-01-02" data-hw-calendar="islamic-umalqura"></div>`],
  ['Carousel', ['getSlideLabel'], `<section class="hw-carousel" data-hw="carousel" aria-label="News" data-hw-empty-label="x"><article data-hw-slide>One</article><article data-hw-slide>Two</article></section>`],
  ['CheckboxGroup', ['requiredMessage'], `<fieldset data-hw="checkbox-group" data-hw-required="true"><legend>Days</legend><label><input type="checkbox" value="sun">Sunday</label></fieldset>`],
  ['Combobox', ['requiredMessage', 'getResultsMessage'], `<div class="hw-combobox" data-hw="combobox"><input class="hw-input" required data-hw-combobox-input aria-label="City"><ul data-hw-combobox-list><li data-hw-value="a">First</li></ul></div>`, () => type('[data-hw-combobox-input]', 'fir')],
  ['CopyButton', ['copiedMessage', 'failedMessage'], `<span class="hw-copy" data-hw="copy-button" data-hw-text="1" data-hw-label="x"><button>Copy</button><span class="hw-copy-message"></span></span>`, async () => copyBoth()],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'requiredMessage'], fields('data-hw-required="true"')],
  ['DateFields', ['dayLabel', 'monthLabel', 'yearLabel', 'unsupportedMessage'], fields('data-hw-value="1850-01-01" data-hw-calendar="islamic-umalqura"')],
  ['DatePicker', ['calendarLabel', 'openLabel', 'calendarSystemLabel', 'gregorianLabel', 'hijriLabel', 'previousLabel', 'nextLabel', 'supportedRangeLabel', 'unsupportedMessage'], picker('1850-01-01', 'data-hw-calendar="islamic-umalqura"')],
  ['FileDropzone', ['getRejectedMessage'], `<div data-hw="file-dropzone" data-hw-max-size="1"><input type="file" data-hw-file-input></div>`, () => choose()],
  ['FilterPanel', ['getActiveMessage'], `<form class="hw-filter-panel" data-hw="filter-panel" data-hw-active-count="2" aria-label="Filters"><button class="hw-filter-panel-toggle">Filters</button><div class="hw-filter-panel-content"></div></form>`],
  ['MultiSelect', ['requiredMessage', 'getResultsMessage'], `<div class="hw-multi-select" data-hw="multi-select" data-hw-required="true"><input class="hw-input" data-hw-multiselect-search aria-label="Cities"><label data-hw-option><input type="checkbox" value="a">First</label></div>`, () => type('[data-hw-multiselect-search]', 'fir')],
  ['Pagination', ['getPageLabel', 'getGapLabel', 'jumpLabel', 'goLabel'], `<nav class="hw-pagination" data-hw="pagination" aria-label="Results" data-hw-total="400" data-hw-current="1"><div data-hw-pagination-items></div></nav>`],
  ['PasswordField', ['showLabel'], `<div data-hw="password-field"><input type="password" data-hw-password-input aria-label="Password"><button data-hw-password-toggle></button></div>`],
  ['PasswordField', ['showLabel', 'hideLabel'], `<div data-hw="password-field"><input type="password" data-hw-password-input aria-label="Password"><button data-hw-password-toggle></button></div>`, () => { find('[data-hw-password-toggle]').click(); collect(); }],
  ['PortalHeader', ['menuLabel'], `<header data-hw="portal-header" data-hw-navigation-label="Main"><a class="hw-portal-brand" href="/">B</a><button data-hw-portal-toggle></button><nav data-hw-portal-navigation></nav></header>`],
  ['ResultsView', ['loadingMessage'], `<section class="hw-results" data-hw="results-view" data-status="loading"><h2 class="hw-results-title">Results</h2><p class="hw-results-status"></p><div class="hw-results-content"></div></section>`],
  ['SearchField', ['clearLabel', 'getResultsMessage'], `<div data-hw="search-field" data-hw-suggestions='["Riyadh"]'><input data-hw-search-input aria-label="Search"><button data-hw-search-clear></button></div>`, () => type('[data-hw-search-input]', 'ri')],
  ['SkipLink', ['skipLabel'], `<a data-hw="skip-link" href="#part"></a>`],
  ['StepProgress', ['completeLabel', 'upcomingLabel'], `<div class="hw-stepper-responsive" data-hw="step-progress" data-hw-label="Steps" data-hw-progress-label="{position}" data-hw-current="b"><ol class="hw-stepper"><li class="hw-step" data-hw-value="a">One</li><li class="hw-step" data-hw-value="b" aria-current="step">Two</li><li class="hw-step" data-hw-value="c">Three</li></ol><div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div></div>`],
  ['Stepper', ['completeLabel', 'upcomingLabel'], `<ol class="hw-stepper" data-hw="stepper" aria-label="Steps"><li class="hw-step"><span>One</span></li><li class="hw-step" aria-current="step"><span>Two</span></li><li class="hw-step"><span>Three</span></li></ol>`],
  ['SummaryList', ['getActionLabel'], `<dl class="hw-summary-list" data-hw="summary-list"><div class="hw-summary-row"><dt class="hw-summary-term">name</dt><dd class="hw-summary-value">Sara</dd><dd class="hw-summary-actions"><a href="/name">getActionLabel</a></dd></div></dl>`],
  ['Tabs', ['overflowLabel'], `<div class="hw-tabs" data-hw="tabs"><div role="tablist" aria-label="Parts"><button role="tab" aria-controls="part">A</button></div><div id="part">A</div></div>`],
  ['TagInput', ['getRemoveLabel', 'requiredMessage'], `<div class="hw-tag-input" data-hw="tag-input" data-hw-value='["Jeddah"]'><ul data-hw-tags></ul><input class="hw-input" required data-hw-tag-input aria-label="Tags"></div>`, () => { find('[data-hw-remove-tag]').click(); collect(); }],
  ['ToastRegion', ['getDismissLabel'], `<div data-hw="toast-region" aria-label="Messages"><div data-hw-toast="1"><strong>Saved</strong><button data-hw-dismiss></button></div></div>`],
  ['ToggleGroup', ['requiredMessage'], `<div data-hw="toggle-group" data-hw-multiple="true" data-hw-required="true"><button data-hw-value="a">List</button></div>`],
  ['TreeView', ['getExpandLabel'], tree()],
  ['TreeView', ['getExpandLabel', 'getCollapseLabel'], tree(), () => { find('[data-hw-tree-toggle]').click(); collect(); }],
];
const controller = (made: { destroy(): void }) => { collect(); return Object.assign(() => made.destroy(), { own: true }); };
const seen = new Set<string>();
function collect() { const text = container.innerHTML + [...container.querySelectorAll<HTMLInputElement>('input, select, textarea')].map(input => input.validationMessage).join('\n'); for (const match of text.matchAll(/(?:common|own):[\w.]+/g)) seen.add(match[0]); }
function type(selector: string, value: string) { const input = find<HTMLInputElement>(selector); input.focus(); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); collect(); }
function choose() { const input = find<HTMLInputElement>('[data-hw-file-input]'); Object.defineProperty(input, 'files', { configurable: true, value: [new File(['large'], 'plan.pdf')] }); input.dispatchEvent(new Event('change', { bubbles: true })); collect(); }
async function copyBoth() {
  for (const works of [true, false]) {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: works ? () => Promise.resolve() : () => Promise.reject(new Error('no')) } });
    find('.hw-copy button').click(); await new Promise(done => setTimeout(done, 5)); collect();
  }
}
it.each(rows)('[vanilla-provider-matrix] %s %j', async (component, expected, html, step) => {
  seen.clear();
  const texts = { ...Object.fromEntries(names.map(name => [name, `common:${name}`])), components: { [component]: Object.fromEntries(names.map(name => [name, `own:${component}.${name}`])) } };
  container = document.createElement('main'); container.innerHTML = html; document.body.append(container);
  ends.push(H.enhance(container, { texts, locale: 'en-GB' })); collect(); await step?.();
  const warnings = (warn.mock.calls as unknown[][]).map(call => String(call[0]));
  expect({ seen: [...seen].sort(), warnings }).toEqual({ seen: expected.map(name => `own:${component}.${name}`).sort(), warnings: [] });
  seen.clear(); collect(); const before = [...seen].sort(), focus = document.activeElement, events: string[] = [];
  for (const type of ['hw:change', 'change', 'input', 'focusin']) container.addEventListener(type, () => events.push(type));
  ends.push(H.enhance(container, { texts: Object.fromEntries(names.map(name => [name, `common:next.${name}`])), locale: 'ar-SA' })); seen.clear(); collect();
  expect([...seen].sort()).toEqual(before.map(entry => entry.replace(/own:[^.]+/, 'common:next')).sort()); expect(document.activeElement).toBe(focus); expect(events).toEqual([]);
  const stay = H.enhance(container); ends.splice(0).filter(end => !(end as { own?: boolean }).own).forEach(end => end()); ends.push(stay); seen.clear(); collect(); expect([...seen]).toEqual([]);
});
