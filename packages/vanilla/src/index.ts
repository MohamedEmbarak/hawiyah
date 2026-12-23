import { createSearchField } from './search-field.js';
import { createTabs } from './tabs.js';
import { createContentNavigation } from './content-navigation.js';
export { createContentNavigation };
export type { ContentNavigationOptions, ContentNavigationController } from './content-navigation.js';
import { createStepper } from './stepper.js';
export { createStepper };
export type { StepperOptions, StepperController } from './stepper.js';
import { createAccordion } from './accordion.js';
export { createAccordion };
export type { AccordionOptions, AccordionController } from './accordion.js';
import { createPortalHeader } from './portal.js';
import { createSkipLink } from './skip-link.js';
export { createSkipLink };
export type { SkipLinkController } from './skip-link.js';
import { createNavigationDrawer } from './navigation-drawer.js';
export { createNavigationDrawer };
export type { NavigationDrawerOptions, NavigationDrawerController } from './navigation-drawer.js';
import { createSideNavigation } from './side-navigation.js';
export { createSideNavigation };
export type { SideNavigationOptions, SideNavigationController } from './side-navigation.js';
import { createStepProgress } from './step-progress.js';
export { createStepProgress };
export type { StepProgressOptions, StepProgressController, StepProgressStep } from './step-progress.js';
import { createSummaryList } from './summary-list.js';
export { createSummaryList };
export type { SummaryListOptions, SummaryListController } from './summary-list.js';
export type { SummaryListAction, SummaryListActionEvent, SummaryListItem } from '@hawiyah/core';
import { createCopyButton } from './copy-button.js';
import { createFilterPanel, createAppliedFilters } from './filter-panel.js';
import { createResultsView } from './results-view.js';
export { createCopyButton };
export type { CopyButtonOptions, CopyButtonController } from './copy-button.js';
export type { CopyStatus, CopyResult } from '@hawiyah/core';
import { createDateFields } from './date-fields.js';
export { createDateFields };
export type { DateFieldsOptions, DateFieldsController } from './date-fields.js';
import { createIdentifierField } from './identifier-field.js';
export { createIdentifierField };
export type { IdentifierFieldOptions, IdentifierFieldController } from './identifier-field.js';
export type { IdentifierFormat, IdentifierFormatRule } from '@hawiyah/core';
export { createPortalHeader };
export type { PortalHeaderOptions, PortalHeaderController } from './portal.js';
import { createDialog } from './dialog.js';
import { createCombobox } from './combobox.js';
import { createTooltip } from './tooltip.js';
import { createPagination } from './pagination.js';
import { createPasswordField } from './password-field.js';
import { createNumberField } from './number-field.js';
import { createRangeSlider } from './range-slider.js';
import { createRating } from './rating.js';
import { createPinInput } from './pin-input.js';
import { createTagInput } from './tag-input.js';
import { createMultiSelect } from './multi-select.js';
import { createFileUpload } from './file-upload.js';
import { createFileDropzone } from './file-dropzone.js';
import { createPopover } from './popover.js';
import { createMenu } from './menu.js';
import { createDrawer } from './drawer.js';
import { createToastRegion } from './toast-region.js';
import { createCalendar } from './calendar.js';
import { createDatePicker } from './date-picker.js';
import { createToggleGroup } from './toggle-group.js';
import { createFeedback } from './feedback.js';
import { createCookieConsent } from './cookie-consent.js';
import { createTreeView } from './tree-view.js';
import { createCarousel } from './carousel.js';
import { createDataTable } from './data-table.js';

export { createTabs, createDialog, createCombobox, createTooltip, createPagination };
export { createSearchField };
export type { SearchFieldOptions, SearchFieldController } from './search-field.js';
export { createPasswordField, createNumberField, createRangeSlider, createRating, createPinInput, createTagInput, createMultiSelect, createFileUpload, createFileDropzone, createPopover, createMenu, createDrawer, createToastRegion };
export { createCalendar, createDatePicker };
export { createToggleGroup, createFeedback, createCookieConsent, createTreeView, createCarousel, createDataTable };
export type { ToggleGroupOptions, ToggleGroupController } from './toggle-group.js';
export type { FeedbackOptions, FeedbackController, FeedbackValue } from './feedback.js';
export type { ConsentChoice, CookieConsentOptions, CookieConsentController } from './cookie-consent.js';
export type { TreeViewOptions, TreeViewController, TreeViewNode } from './tree-view.js';
export type { CarouselOptions, CarouselController } from './carousel.js';
export type { SortDirection, DataTableOptions, DataTableController } from './data-table.js';
export type { CalendarOptions, CalendarController } from './calendar.js';
export type { DatePickerOptions, DatePickerController } from './date-picker.js';
export type { RangeSliderController } from './range-slider.js';
export type { RatingController } from './rating.js';
export type { PinInputController } from './pin-input.js';
export type { TagInputController } from './tag-input.js';
export type { MultiSelectController } from './multi-select.js';
export type { ValueController } from './value-controller.js';
export type { PasswordFieldOptions, PasswordFieldController } from './password-field.js';
export type { NumberFieldOptions, NumberFieldController } from './number-field.js';
export type { RangeSliderOptions } from './range-slider.js';
export type { RatingOptions } from './rating.js';
export type { PinInputOptions } from './pin-input.js';
export type { TagInputOptions } from './tag-input.js';
export type { MultiSelectOptions } from './multi-select.js';
export type { FileUploadOptions, FileUploadController } from './file-upload.js';
export type { FileDropzoneOptions } from './file-dropzone.js';
export type { PopoverOptions, PopoverController } from './popover.js';
export type { MenuOptions, MenuController } from './menu.js';
export type { DrawerOptions, DrawerController } from './drawer.js';
export type { ToastRegionOptions, ToastRegionController } from './toast-region.js';
export type { TabsOptions, TabsController } from './tabs.js';
export type { DialogOptions, DialogController } from './dialog.js';
export type { ComboboxOptions, ComboboxController } from './combobox.js';
export type { TooltipOptions, TooltipController } from './tooltip.js';
export type { PaginationOptions, PaginationController } from './pagination.js';
import { createRadioGroup } from './radio-group.js';
export { createRadioGroup };
export type { RadioGroupOptions, RadioGroupController } from './radio-group.js';
import { createCheckboxGroup } from './checkbox-group.js';
export { createCheckboxGroup };
export type { CheckboxGroupOptions, CheckboxGroupController } from './checkbox-group.js';
import { createErrorSummary } from './error-summary.js';
export { createErrorSummary };
export type { ErrorSummaryOptions, ErrorSummaryController, ErrorSummaryItem } from './error-summary.js';

import { enhanceWith, runningController, type Controller, type EnhanceOptions } from './enhance.js';
export type { EnhanceOptions };
export type { HawiyahCommonTexts, HawiyahSettings, HawiyahTexts } from '@hawiyah/core';

// The controllers that enhance() starts, one line for each: the name written in data-hw and the factory. A new controller
// adds its line, and is started, observed and typed by it. The guides read these names from the built file, so the table
// keeps its name and its place and holds nothing else.
const factories = {
  accordion: createAccordion,
  'applied-filters': createAppliedFilters,
  calendar: createCalendar,
  carousel: createCarousel,
  'checkbox-group': createCheckboxGroup,
  combobox: createCombobox,
  'content-navigation': createContentNavigation,
  'cookie-consent': createCookieConsent,
  'copy-button': createCopyButton,
  'data-table': createDataTable,
  'date-fields': createDateFields,
  'date-picker': createDatePicker,
  dialog: createDialog,
  drawer: createDrawer,
  'error-summary': createErrorSummary,
  feedback: createFeedback,
  'file-dropzone': createFileDropzone,
  'file-upload': createFileUpload,
  'file-upload-list': createFileUploadList,
  'filter-panel': createFilterPanel,
  'identifier-field': createIdentifierField,
  menu: createMenu,
  'multi-select': createMultiSelect,
  'navigation-drawer': createNavigationDrawer,
  'number-field': createNumberField,
  pagination: createPagination,
  'password-field': createPasswordField,
  'pin-input': createPinInput,
  popover: createPopover,
  'portal-header': createPortalHeader,
  'radio-group': createRadioGroup,
  'range-slider': createRangeSlider,
  rating: createRating,
  'results-view': createResultsView,
  'search-field': createSearchField,
  'side-navigation': createSideNavigation,
  'skip-link': createSkipLink,
  'step-progress': createStepProgress,
  stepper: createStepper,
  'summary-list': createSummaryList,
  tabs: createTabs,
  'tag-input': createTagInput,
  'toast-region': createToastRegion,
  'toggle-group': createToggleGroup,
  tooltip: createTooltip,
  'tree-view': createTreeView,
} satisfies Record<string, (element: never, options?: never) => Controller>;
/** The hooks whose controller shows a failed submission itself: enhance() leaves the native controls inside it alone. */
const ownValidity = ['checkbox-group', 'combobox', 'date-fields', 'date-picker', 'file-dropzone', 'identifier-field', 'multi-select', 'pin-input', 'radio-group', 'range-slider', 'rating', 'tag-input', 'toggle-group'] satisfies (keyof typeof factories)[];

/** The controller of each hook: `HwControllerMap['tabs']` is `TabsController`. */
export type HwControllerMap = { [Name in keyof typeof factories]: ReturnType<(typeof factories)[Name]> };
/** Controllers that expose a failed submission themselves, on the root of a group or together with their own constraint. */
const ownValidity = ['combobox', 'date-fields', 'date-picker', 'file-dropzone', 'identifier-field', 'multi-select', 'pin-input', 'range-slider', 'rating', 'tag-input', 'toggle-group'].map(name => `[data-hw="${name}"]`)
  .concat('[data-hw="checkbox-group"] input[type="checkbox"]', '[data-hw="radio-group"] input[type="radio"]').join(', ');
const nativeControls = '.hw-input, .hw-textarea, .hw-select, .hw-checkbox, .hw-radio, .hw-switch, .hw-slider';

/** Enhance existing semantic HTML; call the returned function before removing it. The options also give the common texts, the
 * language and the calendar once for every controller in the root. */
export function enhance(root?: ParentNode, options?: EnhanceOptions): () => void {
  return enhanceWith(factories, ownValidity, root, options);
}

/** The controller that `enhance` started on the element for this hook. `enhance` ends it, so do not call its `destroy`. */
export function getController<Name extends keyof HwControllerMap>(element: Element, name: Name): HwControllerMap[Name] | undefined {
  return runningController(element, name) as HwControllerMap[Name] | undefined;
}

export type * from './change-event.js';
import type { HwChangeEvent } from './change-event.js';
declare global {
  // Every element, so that a listener on what document.querySelector returns is typed too.
  interface ElementEventMap { 'hw:change': HwChangeEvent }
  interface DocumentEventMap { 'hw:change': HwChangeEvent }
}

import { createFileUploadList } from './file-upload-list.js';
export { createFileUploadList };
export type { FileUploadListOptions, FileUploadListController } from './file-upload-list.js';
export { createFilterPanel, createAppliedFilters };
export type { FilterPanelOptions, FilterPanelController, AppliedFiltersOptions, AppliedFiltersController, AppliedFilterItem } from './filter-panel.js';
export { createResultsView };
export type { ResultsStatus, ResultsViewOptions, ResultsViewController } from './results-view.js';
