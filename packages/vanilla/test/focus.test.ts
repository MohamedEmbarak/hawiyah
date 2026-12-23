// @vitest-environment jsdom
// Where `focus()` of a controller goes (CONTRACT.md "Refs and focus"). Every exported controller stands here either with
// the control that it focuses, or in the list of those whose root is the control itself or that have none.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { focusErrorTarget, resetTextWarnings } from '@hawiyah/core';
import * as library from '../src/index.js';
import { english } from '../../core/test/fixtures/common-texts.js';
import { reach } from '../../core/test/fixtures/reader-focus.js';

interface Controller { focus(options?: FocusOptions): void; destroy(): void }
const create = library as unknown as Record<string, (root: HTMLElement, options?: object) => Controller>;
let container: HTMLElement; const ends: (() => void)[] = [];
beforeEach(() => { resetTextWarnings(); container = document.createElement('main'); document.body.append(container); });
afterEach(() => { ends.splice(0).reverse().forEach(end => end()); document.body.replaceChildren(); vi.restoreAllMocks(); });
/** Builds the controller on the first element of the markup, below the common texts of an application. */
function mount([name, html]: Row) {
  container.innerHTML = `<button id="before">x</button><fieldset id="case">${html}</fieldset>`; const group = container.querySelector<HTMLFieldSetElement>('#case')!;
  ends.push(library.enhance(container.querySelector<HTMLElement>('#before')!.parentElement!, { texts: english, locale: 'en-GB' }));
  const controller = create[name]!(group.firstElementChild as HTMLElement); ends.push(() => controller.destroy());
  return { controller, group, find: (selector: string) => group.querySelector<HTMLElement>(selector)! };
}
type Row = [name: string, html: string, target: string];
const choices = (type: string, more = '') => `<fieldset ${more}><legend>x</legend><input type="${type}" value="a" disabled><input type="${type}" value="b"><input type="${type}" value="c" checked></fieldset>`;
const popup = '<div><button data-hw-trigger>open</button><div data-hw-panel hidden><button role="menuitem" data-hw-value="a">A</button></div></div>';
const calendar = '<div aria-label="x" data-hw-value="2026-03-15"></div>';
const controls: Row[] = [
  ['createCombobox', '<div><input data-hw-combobox-input aria-label="x"><ul data-hw-combobox-list><li data-hw-value="a">First</li></ul></div>', '[role=combobox]'],
  ['createSearchField', `<div data-hw-suggestions='["one"]'><input data-hw-search-input aria-label="x" value="o"><button data-hw-search-clear></button></div>`, '[role=combobox]'],
  ['createPasswordField', '<div><input type="password" data-hw-password-input aria-label="x"><button data-hw-password-toggle></button></div>', 'input'],
  ['createNumberField', '<div><input type="number" data-hw-number-input aria-label="x"></div>', 'input'],
  ['createIdentifierField', '<div data-hw-format="iban" data-hw-invalid-message="i"><input data-hw-identifier-input aria-label="x"></div>', 'input'],
  ['createPinInput', '<div><input data-hw-pin-input aria-label="x"></div>', 'input'],
  ['createTagInput', `<div data-hw-value='["one"]'><ul data-hw-tags></ul><input data-hw-tag-input aria-label="x"></div>`, '[data-hw-tag-input]'],
  ['createFileUpload', '<div><input type="file" aria-label="x"></div>', 'input'], ['createFileDropzone', '<div><input type="file" data-hw-file-input aria-label="x"></div>', 'input'],
  ['createDatePicker', '<div data-hw-invalid-message="i"><div><input type="date" aria-label="x" data-hw-date-input><button type="button" data-hw-date-trigger></button></div><dialog data-hw-date-dialog><div data-hw-date-calendar></div></dialog></div>', '[data-hw-date-input]'],
  ['createDateFields', '<fieldset data-hw-incomplete-message="i" data-hw-invalid-message="i"><legend>x</legend><input data-hw-part="day"><input data-hw-part="month"><input data-hw-part="year"></fieldset>', '[data-hw-part=day]'],
  ['createCalendar', calendar, '[data-hw-date="2026-03-15"]'],
  ['createRadioGroup', choices('radio'), '[value=c]'], ['createCheckboxGroup', choices('checkbox'), '[value=b]'],
  ['createToggleGroup', choices('radio'), '[value=c]'], ['createToggleGroup', '<div data-hw-multiple="true" data-hw-required="true" data-hw-required-message="r"><button data-hw-value="a" disabled>A</button><button data-hw-value="b">B</button></div>', 'button:not(:disabled)'],
  ['createRating', '<fieldset><legend>x</legend><input type="radio" name="r" value="1"><input type="radio" name="r" value="2" checked></fieldset>', '[value="2"]'],
  ['createRangeSlider', '<fieldset><legend>x</legend><input type="range" data-hw-lower aria-label="l"><input type="range" data-hw-upper aria-label="u"></fieldset>', '[data-hw-lower]'],
  ['createMultiSelect', '<div><input data-hw-multiselect-search aria-label="x"><label data-hw-option><input type="checkbox" value="a">First</label></div>', '[data-hw-multiselect-search]'],
  ['createTreeView', '<ul aria-label="x"><li role="treeitem" data-hw-value="a">A</li><li role="treeitem" data-hw-value="b" aria-selected="true">B</li></ul>', '[data-hw-value=b]'],
  ['createCopyButton', '<span data-hw-text="1"><button>Copy</button><span class="hw-copy-message"></span></span>', 'button'],
  ['createFeedback', '<div data-hw-success-message="s"><button data-hw-value="yes">Yes</button><button data-hw-value="no">No</button></div>', '[data-hw-value=yes]'],
  ['createRatingFeedback', '<section data-hw-success-message="s"><fieldset class="hw-rating"><legend>x</legend><input type="radio" name="s" value="1"><input type="radio" name="s" value="2" checked></fieldset><div data-hw-feedback-comment><button data-hw-feedback-submit>Send</button></div></section>', '[value="2"]'],
  ['createPopover', popup, '[data-hw-trigger]'], ['createMenu', popup, '[data-hw-trigger]'],
];
/** Not a control of a form: they keep the focus in a disabled fieldset, or there is nothing to disable. */
const always: Row[] = [
  ['createTabs', '<div><div role="tablist" aria-label="x"><button role="tab" aria-controls="one">A</button><button role="tab" aria-controls="two" aria-selected="true">B</button></div><div id="one">a</div><div id="two">b</div></div>', '[aria-controls=two]'],
  ['createResultsView', '<section data-status="ready"><h2 class="hw-results-title">x</h2><p class="hw-results-status"></p><div class="hw-results-content"></div></section>', 'h2'],
  ['createErrorSummary', '<div class="hw-error-summary" data-hw-auto-focus="false"><h2 class="hw-error-summary-title">x</h2><ul class="hw-error-summary-list"><li>m</li></ul></div>', '.hw-error-summary'],
];
/** The root is the control, or a dialog with its own rules for the first focus, or there is no single control. */
const roots = ['createAccordion', 'createAlert', 'createAppliedFilters', 'createCarousel', 'createContentNavigation', 'createCookieConsent', 'createDataTable', 'createDialog', 'createDrawer', 'createFileUploadList', 'createFilterPanel', 'createNavigationDrawer', 'createPagination', 'createPortalHeader', 'createSideNavigation', 'createSkipLink', 'createStepProgress', 'createStepper', 'createSummaryList', 'createToastRegion', 'createTooltip'];

describe('vanilla controllers and focus', () => {
  it('[VANILLA-FOCUS-01] names every exported controller once', () => {
    expect([...new Set([...controls, ...always].map(([name]) => name)), ...roots].sort()).toEqual(Object.keys(library).filter(name => name.startsWith('create')).sort());
  });
  it.each([...controls, ...always])('[VANILLA-FOCUS-02] %s: focus() reaches the control, and nothing after destroy()', (...row) => {
    const { controller, find } = mount(row), target = find(row[2]);
    controller.focus({ preventScroll: true }); expect(document.activeElement).toBe(target);
    target.blur(); controller.destroy(); controller.focus(); expect(document.activeElement).toBe(document.body);
  });
  it.each(controls)('[VANILLA-FOCUS-03] %s: a disabled control does not take the focus', async (...row) => {
    const { controller, group } = mount(row); group.disabled = true;
    // The calendar and the tree have a state of their own: a day has a tabindex, and a row is no native control.
    group.firstElementChild!.setAttribute('aria-disabled', 'true'); await Promise.resolve();
    controller.focus(); expect(document.activeElement).toBe(document.body);
  });
  it.each(controls.filter(([, , target]) => target === '[role=combobox]'))('[VANILLA-FOCUS-04] %s: focus() opens no list, the reader does, and destroy() restores the input', (...row) => {
    const { controller, find } = mount(row), input = find(row[2]), before = document.getElementById('before')!, open = () => input.getAttribute('aria-expanded') === 'true';
    controller.focus(); expect(document.activeElement).toBe(input); expect(open()).toBe(false);
    before.focus(); focusErrorTarget(input); expect(document.activeElement).toBe(input); expect(open()).toBe(false);
    before.focus(); reach(input); expect(open()).toBe(true);
    controller.destroy(); expect(Object.hasOwn(input, 'focus')).toBe(false);
  });
  it('[VANILLA-FOCUS-05] a tree focuses its tab stop, or the row with a value', () => {
    const { controller, find } = mount(controls.find(([name]) => name === 'createTreeView')!), tree = controller as library.TreeViewController;
    tree.focus('a'); expect(document.activeElement).toBe(find('[data-hw-value=a]')); find('[data-hw-value=a]').blur();
    tree.focus(); expect(document.activeElement).toBe(find('[data-hw-value=a]')); tree.focus('missing'); expect(document.activeElement).toBe(find('[data-hw-value=a]'));
  });
  it('[VANILLA-FOCUS-06] a calendar that gets its language later focuses its day then', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    container.innerHTML = calendar; const root = container.firstElementChild as HTMLElement, made = library.createCalendar(root); ends.push(() => made.destroy());
    made.focus(); expect(document.activeElement).toBe(document.body);
    ends.push(library.enhance(container, { texts: english, locale: 'en-GB' })); made.focus(); expect(document.activeElement).toBe(container.querySelector('[data-hw-date="2026-03-15"]'));
  });
});
