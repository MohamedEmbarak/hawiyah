import { createSearchField } from './search-field.js';
import { markFailedSubmission } from './failed-submission.js';
import { observeFieldValue, type FieldValueElement } from '@hawiyah/core';
import { observeReadonlyChoice } from '@hawiyah/core/internal';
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
import { createConfirmDialog } from './confirm-dialog.js';
export { createConfirmDialog };
export type { ConfirmDialogOptions, ConfirmDialogController, ConfirmDialogQuestion } from './confirm-dialog.js';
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
export type { CloseRequest, FocusTarget } from '@hawiyah/core';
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

import { provideSettings, type EnhanceOptions } from './provider.js';
export type { EnhanceOptions } from './provider.js';
export type { HawiyahCommonTexts, HawiyahSettings, HawiyahTexts } from '@hawiyah/core';

type Controller = { destroy(): void };
const registry = new WeakMap<HTMLElement, { controller: Controller; references: number }>();
const factories: Record<string, (element: HTMLElement) => Controller> = {
  'content-navigation': createContentNavigation,
  'summary-list': createSummaryList,
  'step-progress': createStepProgress,
  stepper: element => createStepper(element as HTMLOListElement),
  accordion: createAccordion,
  'navigation-drawer': element => createNavigationDrawer(element as HTMLDialogElement),
  'side-navigation': createSideNavigation, 'copy-button': createCopyButton,
  'filter-panel': element => createFilterPanel(element as HTMLFormElement), 'applied-filters': createAppliedFilters,
  'results-view': createResultsView,
  'portal-header': createPortalHeader,
  'skip-link': element => createSkipLink(element as HTMLAnchorElement),
  tabs: createTabs, dialog: element => createDialog(element as HTMLDialogElement), combobox: createCombobox,
  'confirm-dialog': element => createConfirmDialog(element as HTMLDialogElement),
  'search-field': createSearchField, tooltip: createTooltip, pagination: createPagination, 'password-field': createPasswordField,
  'number-field': createNumberField, 'file-upload-list': createFileUploadList, 'file-upload': createFileUpload,
  'range-slider': createRangeSlider, rating: createRating, 'pin-input': createPinInput, 'tag-input': createTagInput,
  'multi-select': createMultiSelect, 'file-dropzone': createFileDropzone,
  popover: createPopover, menu: createMenu, drawer: element => createDrawer(element as HTMLDialogElement),
  'toast-region': createToastRegion,
  calendar: createCalendar, 'date-picker': createDatePicker,
  'toggle-group': createToggleGroup, feedback: createFeedback, 'cookie-consent': createCookieConsent,
  'tree-view': createTreeView, carousel: createCarousel, 'data-table': createDataTable,
  'date-fields': createDateFields,
  'identifier-field': createIdentifierField,
  'radio-group': createRadioGroup,
  'checkbox-group': createCheckboxGroup,
  'error-summary': createErrorSummary,
};
const selector = Object.keys(factories).map(name => `[data-hw="${name}"]`).join(', ');

/** Controllers that expose a failed submission themselves, on the root of a group or together with their own constraint. */
const ownValidity = ['checkbox-group', 'combobox', 'date-fields', 'date-picker', 'file-dropzone', 'identifier-field', 'multi-select', 'pin-input', 'radio-group', 'range-slider', 'rating', 'tag-input', 'toggle-group'].map(name => `[data-hw="${name}"]`).join(', ');
const nativeControls = '.hw-input, .hw-textarea, .hw-select, .hw-checkbox, .hw-radio, .hw-switch, .hw-slider';

/** Enhance existing semantic HTML; call the returned function before removing it. The options give the common texts, the
 * language and the calendar once for every controller in the root. */
export function enhance(root?: ParentNode, options: EnhanceOptions = {}): () => void {
  const target = root ?? (typeof document === 'undefined' ? undefined : document);
  if (!target) return () => {};
  const elements = [...target.querySelectorAll<HTMLElement>(selector)];
  if ('matches' in target && typeof target.matches === 'function' && target.matches(selector)) elements.unshift(target as HTMLElement);
  const acquired: HTMLElement[] = [];
  const fields: { destroy(): void }[] = [];
  const withdraw = provideSettings(target, options);
  let destroyed = false;
  const release = () => {
    if (destroyed) return;
    destroyed = true;
    for (const field of fields) field.destroy();
    let failed = false;
    let firstError: unknown;
    for (const element of acquired.reverse()) {
      const entry = registry.get(element);
      if (!entry || --entry.references > 0) continue;
      registry.delete(element);
      try { entry.controller.destroy(); } catch (error) { if (!failed) firstError = error; failed = true; }
    }
    withdraw();
    if (failed) throw firstError;
  };
  try {
    for (const element of elements) {
      const existing = registry.get(element);
      if (existing) { existing.references++; acquired.push(element); continue; }
      const factory = factories[element.dataset.hw || ''];
      if (!factory) continue;
      const controller = factory(element);
      registry.set(element, { controller, references: 1 });
      acquired.push(element);
    }
    const inputs = [...target.querySelectorAll<FieldValueElement>('.hw-input, .hw-textarea, .hw-select')];
    if ('matches' in target && typeof target.matches === 'function' && target.matches('.hw-input, .hw-textarea, .hw-select')) inputs.unshift(target as FieldValueElement);
    for (const input of inputs) fields.push(observeFieldValue(input));
    const choices = [...target.querySelectorAll<HTMLInputElement>('.hw-checkbox, .hw-radio, .hw-switch')];
    if ('matches' in target && typeof target.matches === 'function' && target.matches('.hw-checkbox, .hw-radio, .hw-switch')) choices.unshift(target as HTMLInputElement);
    for (const input of choices) fields.push(observeReadonlyChoice(input));
    const controls = [...target.querySelectorAll<HTMLElement>(nativeControls)];
    if ('matches' in target && typeof target.matches === 'function' && target.matches(nativeControls)) controls.unshift(target as HTMLElement);
    for (const control of controls) if (!control.closest(ownValidity)) fields.push(markFailedSubmission(control));
  } catch (error) { release(); throw error; }
  return release;
}

import { createFileUploadList } from './file-upload-list.js';
export { createFileUploadList };
export type { FileUploadListOptions, FileUploadListController } from './file-upload-list.js';
export { createFilterPanel, createAppliedFilters };
export type { FilterPanelOptions, FilterPanelController, AppliedFiltersOptions, AppliedFiltersController, AppliedFilterItem } from './filter-panel.js';
export { createResultsView };
export type { ResultsStatus, ResultsViewOptions, ResultsViewController } from './results-view.js';
