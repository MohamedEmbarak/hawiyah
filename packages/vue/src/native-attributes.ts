import type {ButtonHTMLAttributes, FieldsetHTMLAttributes, HTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, Slot, TextareaHTMLAttributes} from 'vue';
import type { AppliedFilterItem, FileUploadItem, SummaryListAction, SummaryListItem } from '@hawiyah/core';
import { Button as ButtonBase } from './button.js';
import { Checkbox as CheckboxBase } from './checkbox.js';
import { Radio as RadioBase } from './radio.js';
import { Switch as SwitchBase } from './switch.js';
import { TextField as TextFieldBase } from './text-field.js';
import { Textarea as TextareaBase } from './textarea.js';
import { Select as SelectBase } from './select.js';
import { FileUpload as FileUploadBase } from './file-upload.js';
import { IconButton as IconButtonBase } from './icon-button.js';
import { PasswordField as PasswordFieldBase } from './password-field.js';
import { SearchField as SearchFieldBase } from './search-field.js';
import { NumberField as NumberFieldBase } from './number-field.js';
import { Slider as SliderBase } from './slider.js';
import { PinInput as PinInputBase } from './pin-input.js';
import { TagInput as TagInputBase } from './tag-input.js';
import { MultiSelect as MultiSelectBase } from './multi-select.js';
import { FileDropzone as FileDropzoneBase } from './file-dropzone.js';
import { Combobox as ComboboxBase } from './combobox.js';
import { Dialog as DialogBase } from './dialog.js';
import { Drawer as DrawerBase } from './drawer.js';
import { Popover as PopoverBase } from './popover.js';
import { ToggleGroup as ToggleGroupBase } from './toggle-group.js';
import { Calendar as CalendarBase } from './calendar.js';
import { DatePicker as DatePickerBase } from './date-picker.js';
import {NavigationDrawer as NavigationDrawerBase} from './navigation-drawer.js';
import {CopyButton as CopyButtonBase} from './copy-button.js';
import {SideNavigation as SideNavigationBase} from './side-navigation.js';
import {RadioGroup as RadioGroupBase} from './radio-group.js';
import {CheckboxGroup as CheckboxGroupBase} from './checkbox-group.js';
import {ErrorSummary as ErrorSummaryBase} from './error-summary.js';
import {DateFields as DateFieldsBase} from './date-fields.js';
import {IdentifierField as IdentifierFieldBase} from './identifier-field.js';
import {ConfirmationPanel as ConfirmationPanelBase} from './confirmation-panel.js';
import {ResultsView as ResultsViewBase} from './results-view.js';
import { Card as CardBase } from './card.js';
import { Collapsible as CollapsibleBase } from './collapsible.js';
import { Feedback as FeedbackBase } from './feedback.js';
import { FilterGroup as FilterGroupBase } from './filter-panel.js';
import { Link as LinkBase } from './link.js';
import { Menu as MenuBase } from './menu.js';
import { PageHeader as PageHeaderBase } from './page-header.js';
import { RangeSlider as RangeSliderBase } from './range-slider.js';
import { Rating as RatingBase } from './rating.js';
import { Tabs as TabsBase } from './tabs.js';
import { TreeView as TreeViewBase } from './tree-view.js';
import { Accordion as AccordionBase } from './accordion.js';
import { Breadcrumb as BreadcrumbBase } from './breadcrumb.js';
import { Carousel as CarouselBase } from './carousel.js';
import { DataTable as DataTableBase } from './data-table.js';
import { DescriptionList as DescriptionListBase } from './description-list.js';
import { FileUploadList as FileUploadListBase } from './file-upload-list.js';
import { AppliedFilters as AppliedFiltersBase } from './filter-panel.js';
import { NotificationList as NotificationListBase } from './notification-list.js';
import { SecondaryNav as SecondaryNavBase } from './secondary-nav.js';
import { StepProgress as StepProgressBase } from './step-progress.js';
import { Stepper as StepperBase } from './stepper.js';
import { SummaryList as SummaryListBase } from './summary-list.js';
import { Table as TableBase } from './table.js';
import { Timeline as TimelineBase } from './timeline.js';
import { ToastRegion as ToastRegionBase } from './toast-region.js';
import type { AccordionItem } from './accordion.js';
import type { BreadcrumbItem } from './breadcrumb.js';
import type { CarouselSlide } from './carousel.js';
import type { DataTableColumn } from './data-table.js';
import type { DescriptionItem } from './description-list.js';
import type { MenuItem } from './menu.js';
import type { NavigationDrawerItem } from './navigation-drawer.js';
import type { NotificationItem } from './notification-list.js';
import type { SecondaryNavItem } from './secondary-nav.js';
import type { PlainSlot } from './shared.js';
import type { StepItem } from './stepper.js';
import type { TableColumn } from './table.js';
import type { TabItem } from './tabs.js';
import type { TimelineItem } from './timeline.js';
import type { ToastMessage } from './toast-region.js';
import type { TreeNode } from './tree-view.js';

// Vue forwards $attrs at runtime. Describe those native attributes to template
// checkers without turning them into runtime props or consuming DOM listeners.
export type WithNativeAttributes<Component extends new (...args: never[]) => {$props: object}, Attributes, Exposed = unknown> =
  Pick<Component, keyof Component> &
  (new (...args: ConstructorParameters<Component>) => InstanceType<Component> & Exposed & {
    $props: InstanceType<Component>['$props'] & Omit<Attributes, keyof InstanceType<Component>['$props']>;
  });

// defineComponent does not type what a component passes to expose(), so these types add it to the instance that a
// template ref holds. packages/vue/test/public-types.test.ts compares them with the exposed members of each component.
type WithExposed<Component extends new (...args: never[]) => object, Exposed> =
  Pick<Component, keyof Component> & (new (...args: ConstructorParameters<Component>) => InstanceType<Component> & Exposed);
/** What a component with a control exposes (CONTRACT.md "Refs and focus"): `element`, the native control or the root around
 * it, and `focus()`, which goes to the control. */
interface NativeElement<Native extends Element = HTMLElement> { readonly element: Native | null | undefined; focus(options?: FocusOptions): void }
interface Overlay { show(): void; close(): void }
/** `trigger` is the element that opened the dialog, or the event of its activation; it receives the focus on close. */
interface ModalOverlay extends Overlay { readonly element: HTMLDialogElement | null | undefined; show(trigger?: HTMLElement | Event): void }

type FixedInput = Omit<InputHTMLAttributes, 'type' | 'value'>;
type CheckedInput = Omit<FixedInput, 'checked'>;
type FileInput = Omit<FixedInput, 'files'>;
type NamedControl = Pick<InputHTMLAttributes, 'name'>;

export const Button = ButtonBase as unknown as WithNativeAttributes<typeof ButtonBase, ButtonHTMLAttributes, NativeElement<HTMLButtonElement>>;
export const Checkbox = CheckboxBase as unknown as WithNativeAttributes<typeof CheckboxBase, CheckedInput, NativeElement<HTMLInputElement>>;
export const Radio = RadioBase as unknown as WithNativeAttributes<typeof RadioBase, CheckedInput, NativeElement<HTMLInputElement>>;
export const Switch = SwitchBase as unknown as WithNativeAttributes<typeof SwitchBase, CheckedInput, NativeElement<HTMLInputElement>>;
export const TextField = TextFieldBase as unknown as WithNativeAttributes<typeof TextFieldBase, InputHTMLAttributes, NativeElement<HTMLInputElement>>;
export const Textarea = TextareaBase as unknown as WithNativeAttributes<typeof TextareaBase, TextareaHTMLAttributes, NativeElement<HTMLTextAreaElement>>;
export const Select = SelectBase as unknown as WithNativeAttributes<typeof SelectBase, SelectHTMLAttributes, NativeElement<HTMLSelectElement>>;
export const FileUpload = FileUploadBase as unknown as WithNativeAttributes<typeof FileUploadBase, FileInput, NativeElement<HTMLInputElement>>;

export const IconButton = IconButtonBase as unknown as WithNativeAttributes<typeof IconButtonBase, Omit<ButtonHTMLAttributes, 'aria-label'>, NativeElement<HTMLButtonElement>>;

export const PasswordField = PasswordFieldBase as unknown as WithNativeAttributes<typeof PasswordFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const SearchField = SearchFieldBase as unknown as WithNativeAttributes<typeof SearchFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const NumberField = NumberFieldBase as unknown as WithNativeAttributes<typeof NumberFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const Slider = SliderBase as unknown as WithNativeAttributes<typeof SliderBase, FixedInput, NativeElement<HTMLInputElement>>;
export const PinInput = PinInputBase as unknown as WithNativeAttributes<typeof PinInputBase, NamedControl, NativeElement<HTMLInputElement>>;
export const TagInput = TagInputBase as unknown as WithNativeAttributes<typeof TagInputBase, NamedControl, NativeElement<HTMLInputElement>>;
export const MultiSelect = MultiSelectBase as unknown as WithNativeAttributes<typeof MultiSelectBase, NamedControl, NativeElement<HTMLFieldSetElement>>;
export const FileDropzone = FileDropzoneBase as unknown as WithNativeAttributes<typeof FileDropzoneBase, NamedControl, NativeElement<HTMLInputElement>>;

export const Combobox = ComboboxBase as unknown as WithNativeAttributes<typeof ComboboxBase, NamedControl, NativeElement<HTMLInputElement> & Overlay>;

export const DatePicker = DatePickerBase as unknown as WithNativeAttributes<typeof DatePickerBase, Pick<InputHTMLAttributes, 'id' | 'name' | 'form' | 'autocomplete'>, NativeElement<HTMLInputElement>>;

// class and style go to the root span; every other native attribute and listener goes to the button.
export const CopyButton = CopyButtonBase as unknown as WithNativeAttributes<typeof CopyButtonBase, Omit<ButtonHTMLAttributes, 'type' | 'aria-label'>, NativeElement<HTMLButtonElement>>;

// Every native attribute reaches the fieldset; aria-label or aria-labelledby names it in place of label.
export const DateFields = DateFieldsBase as unknown as WithNativeAttributes<typeof DateFieldsBase, FieldsetHTMLAttributes, NativeElement<HTMLFieldSetElement>>;
// The component writes dir, inputmode, spellcheck and autocapitalize itself, and the format takes the place of the native
// constraints: a maxlength would cut a pasted text. Every other native attribute reaches the input.
export const IdentifierField = IdentifierFieldBase as unknown as WithNativeAttributes<typeof IdentifierFieldBase, Omit<FixedInput, 'dir' | 'inputmode' | 'spellcheck' | 'autocapitalize' | 'maxlength' | 'minlength' | 'pattern' | 'min' | 'max' | 'step'>, NativeElement<HTMLInputElement>>;
// Every native attribute reaches the fieldset; aria-label or aria-labelledby names it in place of label.
export const RadioGroup = RadioGroupBase as unknown as WithNativeAttributes<typeof RadioGroupBase, FieldsetHTMLAttributes, NativeElement<HTMLFieldSetElement>>;
export const CheckboxGroup = CheckboxGroupBase as unknown as WithNativeAttributes<typeof CheckboxGroupBase, FieldsetHTMLAttributes, NativeElement<HTMLFieldSetElement>>;
// Every native attribute reaches the root; title is the heading of the summary, never a tooltip.
export const ErrorSummary = ErrorSummaryBase as unknown as WithNativeAttributes<typeof ErrorSummaryBase, HTMLAttributes, NativeElement>;

export const Dialog = DialogBase as unknown as WithExposed<typeof DialogBase, ModalOverlay>;
export const Drawer = DrawerBase as unknown as WithExposed<typeof DrawerBase, ModalOverlay>;
export const Popover = PopoverBase as unknown as WithExposed<typeof PopoverBase, NativeElement & Overlay>;
export const Calendar = CalendarBase as unknown as WithExposed<typeof CalendarBase, NativeElement>;
export const ConfirmationPanel = ConfirmationPanelBase as unknown as WithExposed<typeof ConfirmationPanelBase, NativeElement>;
export const Link = LinkBase as unknown as WithExposed<typeof LinkBase, NativeElement<HTMLAnchorElement>>;
export const Card = CardBase as unknown as WithExposed<typeof CardBase, NativeElement>;
export const PageHeader = PageHeaderBase as unknown as WithExposed<typeof PageHeaderBase, NativeElement>;
export const Collapsible = CollapsibleBase as unknown as WithExposed<typeof CollapsibleBase, NativeElement<HTMLDetailsElement>>;
export const FilterGroup = FilterGroupBase as unknown as WithExposed<typeof FilterGroupBase, NativeElement<HTMLDetailsElement>>;
export const Rating = RatingBase as unknown as WithExposed<typeof RatingBase, NativeElement<HTMLFieldSetElement>>;
export const RangeSlider = RangeSliderBase as unknown as WithExposed<typeof RangeSliderBase, NativeElement<HTMLFieldSetElement>>;
export const Feedback = FeedbackBase as unknown as WithExposed<typeof FeedbackBase, NativeElement>;
// With `multiple` the value is a list and without it a string, so a strict template takes a string ref or a list ref.
type Chosen<Multiple extends boolean, List> = Multiple extends true ? List : string;
type ToggleGroupInstance = InstanceType<typeof ToggleGroupBase>;
type ToggleGroupProps<Multiple extends boolean> = Omit<ToggleGroupInstance['$props'], 'multiple' | 'modelValue' | 'defaultValue' | 'onUpdate:modelValue'> & {
  multiple?: Multiple; modelValue?: Chosen<Multiple, readonly string[]>; defaultValue?: Chosen<Multiple, readonly string[]>; 'onUpdate:modelValue'?: (value: Chosen<Multiple, string[]>) => unknown;
};
export const ToggleGroup = ToggleGroupBase as unknown as Pick<typeof ToggleGroupBase, keyof typeof ToggleGroupBase> &
  (new <Multiple extends boolean = false>(props: ToggleGroupProps<Multiple>, ...rest: ConstructorParameters<typeof ToggleGroupBase>) => Omit<ToggleGroupInstance, '$props'> & NativeElement<HTMLFieldSetElement> & { $props: ToggleGroupProps<Multiple> });
export const ResultsView = ResultsViewBase as unknown as WithExposed<typeof ResultsViewBase, NativeElement>;

// The entry of a list may carry fields of the application (CONTRACT.md "Item content"). `Own` names the props that hold the
// entries or hand one back and `Slots` the slots that draw one, so a strict template knows the application's type there.
type OfEntries<Component extends abstract new (...args: never[]) => { $props: object; $slots: object }, Own, Slots = InstanceType<Component>['$slots'], Exposed = unknown> =
  Omit<InstanceType<Component>, '$props' | '$slots'> & Exposed & { $props: Omit<InstanceType<Component>['$props'], keyof Own> & Own; $slots: Slots };
type Options<Component> = Pick<Component, keyof Component>;
/** An empty list written in the template (`:items="[]"`) has entries of the type `never`, which has no field: any field is right there. */
type Entry<Item> = [Item] extends [never] ? any : Item;
type EntrySlot<Item> = Slot<{ item: Entry<Item>; index: number }>;

type AccordionOf<Item> = OfEntries<typeof AccordionBase, { items: readonly Item[] }, { title?: EntrySlot<Item>; content?: EntrySlot<Item> }>;
export const Accordion = AccordionBase as unknown as Options<typeof AccordionBase> & (new <Item extends AccordionItem = AccordionItem>(props: AccordionOf<Item>['$props']) => AccordionOf<Item>);
type TabsOf<Item> = OfEntries<typeof TabsBase, { items: readonly Item[] }, { tab?: EntrySlot<Item>; panel?: EntrySlot<Item> }, NativeElement>;
export const Tabs = TabsBase as unknown as Options<typeof TabsBase> & (new <Item extends TabItem = TabItem>(props: TabsOf<Item>['$props']) => TabsOf<Item>);
type CarouselOf<Item> = OfEntries<typeof CarouselBase, { slides: readonly Item[] }, { slide?: EntrySlot<Item> }>;
export const Carousel = CarouselBase as unknown as Options<typeof CarouselBase> & (new <Item extends CarouselSlide = CarouselSlide>(props: CarouselOf<Item>['$props']) => CarouselOf<Item>);
type DescriptionListOf<Item> = OfEntries<typeof DescriptionListBase, { items: readonly Item[] }, { item?: EntrySlot<Item> }>;
export const DescriptionList = DescriptionListBase as unknown as Options<typeof DescriptionListBase> & (new <Item extends DescriptionItem = DescriptionItem>(props: DescriptionListOf<Item>['$props']) => DescriptionListOf<Item>);
type TimelineOf<Item> = OfEntries<typeof TimelineBase, { items: readonly Item[] }, { item?: EntrySlot<Item> }>;
export const Timeline = TimelineBase as unknown as Options<typeof TimelineBase> & (new <Item extends TimelineItem = TimelineItem>(props: TimelineOf<Item>['$props']) => TimelineOf<Item>);
type NotificationListOf<Item> = OfEntries<typeof NotificationListBase, { items: readonly Item[]; getMarkReadLabel?: string | ((item: Entry<Item>) => string); getDismissLabel?: string | ((item: Entry<Item>) => string) }, { item?: EntrySlot<Item> }>;
export const NotificationList = NotificationListBase as unknown as Options<typeof NotificationListBase> & (new <Item extends NotificationItem = NotificationItem>(props: NotificationListOf<Item>['$props']) => NotificationListOf<Item>);
type SummaryListOf<Item> = OfEntries<typeof SummaryListBase, { items: readonly Item[]; getActionLabel?: string | ((action: SummaryListAction, item: Entry<Item>) => string) }, { value?: EntrySlot<Item> }>;
export const SummaryList = SummaryListBase as unknown as Options<typeof SummaryListBase> & (new <Item extends SummaryListItem = SummaryListItem>(props: SummaryListOf<Item>['$props']) => SummaryListOf<Item>);

type CellSlots<Row, Column> = { [name: `cell-${string}`]: Slot<{ row: Entry<Row>; index: number; column: Column }> | undefined };
type TableOf<Row> = OfEntries<typeof TableBase, { columns?: readonly TableColumn<Row>[]; rows?: readonly Row[]; rowKey?: (row: Entry<Row>, index: number) => string | number }, { default?: PlainSlot } & CellSlots<Row, TableColumn<Row>>>;
export const Table = TableBase as unknown as Options<typeof TableBase> & (new <Row extends object = Record<string, unknown>>(props: TableOf<Row>['$props']) => TableOf<Row>);
type DataTableOf<Row> = OfEntries<typeof DataTableBase, { columns: readonly DataTableColumn<Row>[]; rows: readonly Row[]; rowKey?: (row: Entry<Row>, index: number) => string | number; getSortLabel?: string | ((column: DataTableColumn<Row>, direction: 'ascending' | 'descending') => string) }, CellSlots<Row, DataTableColumn<Row>>>;
export const DataTable = DataTableBase as unknown as Options<typeof DataTableBase> & (new <Row extends object = Record<string, unknown>>(props: DataTableOf<Row>['$props']) => DataTableOf<Row>);

type TreeViewOf<Item> = OfEntries<typeof TreeViewBase, { items: readonly Item[]; getExpandLabel?: string | ((node: Entry<Item>) => string); getCollapseLabel?: string | ((node: Entry<Item>) => string) }, InstanceType<typeof TreeViewBase>['$slots'], NativeElement>;
export const TreeView = TreeViewBase as unknown as Options<typeof TreeViewBase> & (new <Item extends TreeNode = TreeNode>(props: TreeViewOf<Item>['$props']) => TreeViewOf<Item>);
type StepProgressOf<Item> = OfEntries<typeof StepProgressBase, { items: readonly Item[]; getNextLabel?: string | ((item: Entry<Item>) => string) }>;
export const StepProgress = StepProgressBase as unknown as Options<typeof StepProgressBase> & (new <Item extends StepItem = StepItem>(props: StepProgressOf<Item>['$props']) => StepProgressOf<Item>);
type ToastRegionOf<Item> = OfEntries<typeof ToastRegionBase, { messages: readonly Item[]; getDismissLabel?: string | ((message: Entry<Item>) => string) }>;
export const ToastRegion = ToastRegionBase as unknown as Options<typeof ToastRegionBase> & (new <Item extends ToastMessage = ToastMessage>(props: ToastRegionOf<Item>['$props']) => ToastRegionOf<Item>);
type AppliedFiltersOf<Item> = OfEntries<typeof AppliedFiltersBase, { items: readonly Item[]; getRemoveLabel?: string | ((item: Entry<Item>) => string) }>;
export const AppliedFilters = AppliedFiltersBase as unknown as Options<typeof AppliedFiltersBase> & (new <Item extends AppliedFilterItem = AppliedFilterItem>(props: AppliedFiltersOf<Item>['$props']) => AppliedFiltersOf<Item>);
type MenuOf<Item> = OfEntries<typeof MenuBase, { items: readonly Item[] }, InstanceType<typeof MenuBase>['$slots'], NativeElement>;
export const Menu = MenuBase as unknown as Options<typeof MenuBase> & (new <Item extends MenuItem = MenuItem>(props: MenuOf<Item>['$props']) => MenuOf<Item>);
type BreadcrumbOf<Item> = OfEntries<typeof BreadcrumbBase, { items: readonly Item[] }>;
export const Breadcrumb = BreadcrumbBase as unknown as Options<typeof BreadcrumbBase> & (new <Item extends BreadcrumbItem = BreadcrumbItem>(props: BreadcrumbOf<Item>['$props']) => BreadcrumbOf<Item>);
type StepperOf<Item> = OfEntries<typeof StepperBase, { items: readonly Item[] }>;
export const Stepper = StepperBase as unknown as Options<typeof StepperBase> & (new <Item extends StepItem = StepItem>(props: StepperOf<Item>['$props']) => StepperOf<Item>);
type SecondaryNavOf<Item> = OfEntries<typeof SecondaryNavBase, { items: readonly Item[] }>;
export const SecondaryNav = SecondaryNavBase as unknown as Options<typeof SecondaryNavBase> & (new <Item extends SecondaryNavItem = SecondaryNavItem>(props: SecondaryNavOf<Item>['$props']) => SecondaryNavOf<Item>);
type FileUploadListOf<Item> = OfEntries<typeof FileUploadListBase, { files: readonly Item[] }>;
export const FileUploadList = FileUploadListBase as unknown as Options<typeof FileUploadListBase> & (new <Item extends FileUploadItem = FileUploadItem>(props: FileUploadListOf<Item>['$props']) => FileUploadListOf<Item>);
type NavigationDrawerOf<Item> = OfEntries<WithNativeAttributes<typeof NavigationDrawerBase, Pick<HTMLAttributes, 'id'>, Overlay & Pick<ModalOverlay, 'element'>>, { items: readonly Item[] }>;
export const NavigationDrawer = NavigationDrawerBase as unknown as Options<typeof NavigationDrawerBase> & (new <Item extends NavigationDrawerItem = NavigationDrawerItem>(props: NavigationDrawerOf<Item>['$props']) => NavigationDrawerOf<Item>);
// Every native attribute reaches the nav; aria-label or aria-labelledby names it in place of label.
type SideNavigationOf<Item> = OfEntries<WithNativeAttributes<typeof SideNavigationBase, HTMLAttributes>, { items: readonly Item[] }>;
export const SideNavigation = SideNavigationBase as unknown as Options<typeof SideNavigationBase> & (new <Item extends NavigationDrawerItem = NavigationDrawerItem>(props: SideNavigationOf<Item>['$props']) => SideNavigationOf<Item>);
