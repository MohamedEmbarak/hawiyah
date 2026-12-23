// What a template reference or a query gives and where its `focus()` goes (CONTRACT.md "Refs and focus"). Every exported
// component and directive stands here either with the control that it focuses, or in the list of those without `focus()`.
import '@angular/compiler';
import './fixtures/texts';
import { Component, ViewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { focusErrorTarget } from '@hawiyah/core';
import { provideHawiyah } from '@hawiyah/angular';
import { english } from '../../core/test/fixtures/common-texts';
import { reach } from '../../core/test/fixtures/reader-focus';
import { declarations, valueControls } from './fixtures/scenarios';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

interface Handle { focus(options?: FocusOptions): void }
type Row = [component: string, element: string, target: string, content?: string];
type Definition = { selectors: string[][]; exportAs: string[] | null };
const definition = (name: string) => { const type = declarations.find(entry => entry.name === name)!.type as unknown as { ɵcmp?: Definition; ɵdir?: Definition }; return (type.ɵcmp ?? type.ɵdir)!; };
const camel = (selector: string) => selector.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
/** The name of the class in a template: its element or attribute that starts with hw. */
const named = (name: string) => [...new Set(definition(name).selectors.map(parts => camel(parts.find(part => /^hw/.test(part))!)))];
/** Mounts one component, reached through `exportAs` and a template reference; the application focuses it in ngAfterViewInit on request. */
function mount([name, element, , content = 'x']: Row, extra = '', atOnce = false) {
  const tag = element.split(' ')[0];
  class Host {
    options = [{ value: 'a', label: 'First', disabled: true }, { value: 'b', label: 'Second' }, { value: 'c', label: 'Third' }]; value: unknown; disabled = false;
    nodes = [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }]; branches = ['a']; actions = [{ value: 'a', label: 'A' }]; errors = [{ fieldId: 'a', message: 'm' }]; chosen = ['c']; tags = ['one']; terms = ['one'];
    it!: Handle; ngAfterViewInit() { if (atOnce) this.it.focus(); }
  }
  ViewChild('it')(Host.prototype, 'it');
  Component({ standalone: true, imports: declarations.map(({ type }) => type), template: `<button type="button" id="before">x</button><div id="case"><${element} #it="${named(name)[0]}" ${extra}>${content}</${tag}></div>` })(Host);
  TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: english, locale: 'en-GB' })] });
  const fixture = TestBed.createComponent(Host); document.body.append(fixture.nativeElement); fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, find: (selector: string) => document.querySelector<HTMLElement>(`#case :is(${selector})`)! };
}
/** The second value is the element with its attributes, the third where `focus()` goes. */
const controls: Row[] = [
  ['HwButtonDirective', 'button hwButton', 'button'], ['HwIconButtonComponent', 'hw-icon-button label="x"', 'button'], ['HwCopyButtonComponent', 'hw-copy-button label="x" text="1"', 'button'],
  ['HwLinkDirective', 'a hwLink href="/"', 'a'], ['HwCardComponent', 'hw-card title="x" href="/"', 'a.hw-card-link'], ['HwCardComponent', 'hw-card href="/" aria-label="x"', 'a.hw-card-link'],
  ['HwCardRootDirective', 'article hwCardRoot', 'a.hw-card-link', '<a hwCardLink href="/">x</a>'], ['HwCardLinkDirective', 'a hwCardLink href="/"', 'a'],
  ['HwServiceCardComponent', 'hw-service-card title="x" href="/" actionLabel="x"', 'a.hw-card-link'],
  ['HwTextFieldComponent', 'hw-text-field label="x"', 'input'], ['HwTextareaComponent', 'hw-textarea label="x"', 'textarea'], ['HwSelectComponent', 'hw-select label="x" [options]="options"', 'select', ''],
  ['HwCheckboxComponent', 'hw-checkbox label="x"', 'input', ''], ['HwSwitchComponent', 'hw-switch label="x"', 'input', ''],
  ['HwPasswordFieldComponent', 'hw-password-field label="x"', 'input'], ['HwNumberFieldComponent', 'hw-number-field label="x"', 'input'], ['HwIdentifierFieldComponent', 'hw-identifier-field label="x" format="iban" invalidMessage="i"', 'input'],
  ['HwSearchFieldComponent', 'hw-search-field label="x" [suggestions]="terms" value="o"', '[role=combobox]'], ['HwComboboxComponent', 'hw-combobox label="x" [options]="options" emptyMessage="e"', '[role=combobox]'],
  ['HwTagInputComponent', 'hw-tag-input label="x" [value]="tags"', 'input:not([type=hidden])'], ['HwPinInputComponent', 'hw-pin-input label="x"', 'input'], ['HwSliderComponent', 'hw-slider label="x"', 'input'],
  ['HwFileUploadComponent', 'hw-file-upload label="x"', 'input'], ['HwFileDropzoneComponent', 'hw-file-dropzone label="x"', 'input'],
  ['HwDatePickerComponent', 'hw-date-picker label="x" invalidMessage="i"', 'input[type=text]'], ['HwDateFieldsComponent', 'hw-date-fields label="x" incompleteMessage="i" invalidMessage="i"', 'input'],
  ['HwRadioGroupComponent', 'hw-radio-group label="x" [options]="options" value="c"', 'input[value=c]'], ['HwCheckboxGroupComponent', 'hw-checkbox-group label="x" [options]="options" [value]="chosen"', 'input[value=b]'],
  ['HwToggleGroupComponent', 'hw-toggle-group label="x" [options]="options"', 'input[value=b]'], ['HwToggleGroupComponent', 'hw-toggle-group label="x" [options]="options" multiple required requiredMessage="r"', 'button:nth-of-type(2)'],
  ['HwRatingComponent', 'hw-rating label="x" [value]="3"', 'input[value="3"]'], ['HwRangeSliderComponent', 'hw-range-slider label="x" lowerLabel="l" upperLabel="u"', 'input[type=range]'],
  ['HwMultiSelectComponent', 'hw-multi-select label="x" [options]="options" emptyMessage="e" searchLabel="s"', 'input[type=search], input[type=text]'],
  ['HwFeedbackComponent', 'hw-feedback label="x" successMessage="s"', '.hw-feedback-actions button'],
  ['HwCalendarComponent', 'hw-calendar label="x" value="2026-03-15"', '[data-date="2026-03-15"]'], ['HwTreeViewComponent', 'hw-tree-view label="x" [items]="nodes" [expanded]="branches" value="b"', '[role=treeitem]:nth-child(2)'],
  ['HwPopoverComponent', 'hw-popover label="x" triggerLabel="open"', 'button'], ['HwMenuComponent', 'hw-menu label="x" [items]="actions" triggerLabel="open"', 'button'],
];
/** Controls that have no `disabled`, or keep the focus while they are: a summary is where the reader learns of the state. */
const always: Row[] = [
  ['HwTabsComponent', 'hw-tabs label="x" value="c"', '[role=tab]:nth-child(3)', '<hw-tab value="a" label="A" disabled>x</hw-tab><hw-tab value="b" label="B">x</hw-tab><hw-tab value="c" label="C">x</hw-tab>'],
  ['HwCardComponent', 'hw-card title="x" expandLabel="more" collapseLabel="less" disabled', 'button', '<p hwCardDetails>x</p>'], ['HwCardComponent', 'hw-card title="x" href="/" disabled disabledReason="why"', 'a.hw-card-link'],
  ['HwCollapsibleComponent', 'hw-collapsible label="x"', 'summary'], ['HwFilterGroupComponent', 'hw-filter-group label="x"', 'summary'],
  ['HwPageHeaderComponent', 'hw-page-header title="x" [headingLevel]="3"', 'h3'], ['HwResultsViewComponent', 'hw-results-view title="x" status="loading"', 'h2'],
  ['HwConfirmationPanelComponent', 'hw-confirmation-panel title="x"', 'h1'], ['HwErrorSummaryComponent', 'hw-error-summary title="x" [autoFocus]="false" [items]="errors"', '[role=group]'],
];
/** No `focus()`: the class of a component without a control, a directive, or a dialog, whose native element has its own rules. */
const others = [
  'HwAccordionComponent', 'HwAccordionMotionDirective', 'HwAlertComponent', 'HwAppShellComponent', 'HwAppliedFiltersComponent', 'HwAspectRatioComponent', 'HwAvatarComponent',
  'HwAvatarGroupComponent', 'HwBadgeComponent', 'HwBreadcrumbComponent', 'HwButtonGroupComponent', 'HwCardActionsDirective', 'HwCardBodyDirective', 'HwCardDescriptionDirective', 'HwCardDetailsDirective', 'HwCardFooterDirective', 'HwCardHeaderDirective', 'HwCardIconComponent', 'HwCardMediaDirective', 'HwCardTitleDirective', 'HwCarouselComponent', 'HwCenterComponent', 'HwChipComponent', 'HwColumnsComponent',
  'HwContainerComponent', 'HwContentNavigationComponent', 'HwCookieConsentComponent', 'HwDataTableComponent', 'HwDescriptionListComponent', 'HwDialogComponent', 'HwDividerComponent',
  'HwDrawerComponent', 'HwEmptyStateComponent', 'HwFeaturedIconComponent', 'HwFieldComponent', 'HwFileUploadListComponent', 'HwFilterPanelComponent', 'HwGridComponent', 'HwIconComponent', 'HwInlineComponent', 'HwInputEndDirective',
  'HwInputGroupComponent', 'HwInputStartDirective', 'HwMenuTriggerDirective', 'HwMeterComponent', 'HwMobileTopBarComponent', 'HwNavigationDrawerComponent', 'HwNotificationListComponent',
  'HwPaginationComponent', 'HwPopoverTriggerDirective', 'HwPortalFooterComponent', 'HwPortalHeaderComponent', 'HwPortalLayoutComponent', 'HwProgressComponent', 'HwRatingDisplayComponent',
  'HwSecondaryNavComponent', 'HwSectionComponent', 'HwServiceDetailsComponent', 'HwSideNavigationComponent', 'HwSidebarComponent', 'HwSiteVerificationComponent',
  'HwSkeletonComponent', 'HwSpacerComponent', 'HwSpinnerComponent', 'HwStackComponent', 'HwStatComponent', 'HwStepProgressComponent', 'HwStepperComponent', 'HwSummaryCardComponent',
  'HwSummaryListComponent', 'HwTabComponent', 'HwTableComponent', 'HwTimelineComponent', 'HwToastRegionComponent', 'HwTooltipComponent', 'HwTooltipTriggerDirective',
];

describe('Angular references and focus', () => {
  it('[NG-FOCUS-01] names every exported component and directive once, and every form control has focus()', () => {
    const rows = [...new Set([...controls, ...always].map(([component]) => component))];
    expect([...rows, ...others].sort()).toEqual(declarations.map(({ name }) => name).sort());
    expect(declarations.filter(({ type }) => typeof type.prototype.focus === 'function').map(({ name }) => name).sort()).toEqual([...rows].sort());
    expect(valueControls.filter(name => !rows.includes(name))).toEqual([]);
  });
  it.each([...controls, ...always])('[NG-FOCUS-02] %s: focus() reaches the control, also in ngAfterViewInit of the application', (...row) => {
    const { host, find } = mount(row), [, , target] = row;
    host.it.focus({ preventScroll: true }); expect(document.activeElement).toBe(find(target));
    TestBed.resetTestingModule(); document.body.replaceChildren();
    const second = mount(row, '', true); expect(document.activeElement).toBe(second.find(target));
  });
  it.each(controls)('[NG-FOCUS-03] %s: a disabled control does not take the focus', (...row) => {
    const { host } = mount(row, 'disabled'); host.it.focus(); expect(document.activeElement).toBe(document.body);
  });
  it.each(controls.filter(([, , target]) => target === '[role=combobox]'))('[NG-FOCUS-04] %s: focus() opens no list, the reader does', (...row) => {
    const { host, find, fixture } = mount(row), input = find(row[2]), before = document.getElementById('before')!, open = () => { fixture.detectChanges(); return input.getAttribute('aria-expanded') === 'true'; };
    host.it.focus(); expect(document.activeElement).toBe(input); expect(open()).toBe(false);
    before.focus(); fixture.detectChanges(); focusErrorTarget(input); expect(document.activeElement).toBe(input); expect(open()).toBe(false);
    before.focus(); fixture.detectChanges(); reach(input); expect(open()).toBe(true);
  });
  it('[NG-FOCUS-05] the title of a page is focusable only while it has the focus', () => {
    const { host, find } = mount(['HwPageHeaderComponent', 'hw-page-header title="x"', 'h1']), title = find('h1');
    expect(title.hasAttribute('tabindex')).toBe(false); host.it.focus(); expect(document.activeElement).toBe(title); expect(title.getAttribute('tabindex')).toBe('-1');
    title.blur(); expect(title.hasAttribute('tabindex')).toBe(false);
  });
  it.each(declarations.map(({ name }) => name))('[NG-FOCUS-06] %s: a template reads it under its selector in camel case', name => {
    expect(named(name)).toHaveLength(1); expect(definition(name).exportAs).toEqual(named(name));
  });
});
