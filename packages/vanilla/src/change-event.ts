// The public types of the event hw:change; index.ts exports every name of this file. Nothing here runs.
import type { ChangeDetails } from './change-details.js';

export type AccordionChangeDetail = ChangeDetails['Accordion'];
export type AppliedFiltersChangeDetail = ChangeDetails['AppliedFilters'];
export type CalendarChangeDetail = ChangeDetails['Calendar'];
export type CarouselChangeDetail = ChangeDetails['Carousel'];
export type CheckboxGroupChangeDetail = ChangeDetails['CheckboxGroup'];
export type CollapsibleChangeDetail = ChangeDetails['Collapsible'];
export type ComboboxChangeDetail = ChangeDetails['Combobox'];
export type ContentNavigationChangeDetail = ChangeDetails['ContentNavigation'];
export type CookieConsentChangeDetail = ChangeDetails['CookieConsent'];
export type CopyButtonChangeDetail = ChangeDetails['CopyButton'];
export type DataTableChangeDetail = ChangeDetails['DataTable'];
export type DateFieldsChangeDetail = ChangeDetails['DateFields'];
export type DatePickerChangeDetail = ChangeDetails['DatePicker'];
export type DialogChangeDetail = ChangeDetails['Dialog'];
export type DrawerChangeDetail = ChangeDetails['Drawer'];
export type FeedbackChangeDetail = ChangeDetails['Feedback'];
export type FileDropzoneChangeDetail = ChangeDetails['FileDropzone'];
export type FileUploadChangeDetail = ChangeDetails['FileUpload'];
export type FileUploadListChangeDetail = ChangeDetails['FileUploadList'];
export type FilterPanelChangeDetail = ChangeDetails['FilterPanel'];
export type IdentifierFieldChangeDetail = ChangeDetails['IdentifierField'];
export type MenuChangeDetail = ChangeDetails['Menu'];
export type MultiSelectChangeDetail = ChangeDetails['MultiSelect'];
export type NavigationDrawerChangeDetail = ChangeDetails['NavigationDrawer'];
export type NumberFieldChangeDetail = ChangeDetails['NumberField'];
export type PaginationChangeDetail = ChangeDetails['Pagination'];
export type PasswordFieldChangeDetail = ChangeDetails['PasswordField'];
export type PinInputChangeDetail = ChangeDetails['PinInput'];
export type PopoverChangeDetail = ChangeDetails['Popover'];
export type PortalHeaderChangeDetail = ChangeDetails['PortalHeader'];
export type RadioGroupChangeDetail = ChangeDetails['RadioGroup'];
export type RangeSliderChangeDetail = ChangeDetails['RangeSlider'];
export type RatingChangeDetail = ChangeDetails['Rating'];
export type ResultsViewChangeDetail = ChangeDetails['ResultsView'];
export type SearchFieldChangeDetail = ChangeDetails['SearchField'];
export type StepperChangeDetail = ChangeDetails['Stepper'];
export type StepProgressChangeDetail = ChangeDetails['StepProgress'];
export type SummaryListChangeDetail = ChangeDetails['SummaryList'];
export type TabsChangeDetail = ChangeDetails['Tabs'];
export type TagInputChangeDetail = ChangeDetails['TagInput'];
export type ToastRegionChangeDetail = ChangeDetails['ToastRegion'];
export type ToggleGroupChangeDetail = ChangeDetails['ToggleGroup'];
export type TreeViewChangeDetail = ChangeDetails['TreeView'];

type AnyDetail = ChangeDetails[keyof ChangeDetails];
type KeyIn<Detail> = Detail extends unknown ? keyof Detail : never;
type ValueIn<Detail, Key extends PropertyKey> = Detail extends { [Name in Key]: infer Value } ? Value : never;
/** What a listener can read that hears every component: each key of each controller, when the event has it. */
export type HwChangeDetail = { [Key in KeyIn<AnyDetail>]?: ValueIn<AnyDetail, Key> };
/** The event `hw:change`. It bubbles from the root of the component, the element that carries `data-hw`. */
export type HwChangeEvent<Detail = HwChangeDetail> = CustomEvent<Detail>;
