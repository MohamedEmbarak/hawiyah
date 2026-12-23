import type {ButtonHTMLAttributes, FieldsetHTMLAttributes, HTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes} from 'vue';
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
import { ConfirmDialog as ConfirmDialogBase } from './confirm-dialog.js';
import { Dialog as DialogBase } from './dialog.js';
import { DialogClose as DialogCloseBase, DialogRoot as DialogRootBase, DrawerRoot as DrawerRootBase } from './dialog-root.js';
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

// Vue forwards $attrs at runtime. Describe those native attributes to template
// checkers without turning them into runtime props or consuming DOM listeners.
// The first type argument is the component itself: the guide follows it to write the table of the props.
type AnyComponent = new (...args: never[]) => {$props: object};
export type WithNativeAttributes<Component extends AnyComponent, Attributes, Exposed = unknown, Unused extends string = never> =
  Pick<Component, keyof Component> &
  (new (...args: ConstructorParameters<Component>) => Offered<Component, Unused> & Exposed & {
    $props: Offered<Component, Unused>['$props'] & Omit<Attributes, keyof InstanceType<Component>['$props']>;
  });
/** The instance of a component without the props that only another member of its family has. */
type Offered<Component extends AnyComponent, Unused extends string> = [Unused] extends [never] ? InstanceType<Component> :
  Omit<InstanceType<Component>, '$props' | Unused> & { $props: Omit<InstanceType<Component>['$props'], Unused> };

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
type NamedControl = Pick<InputHTMLAttributes, 'id' | 'name' | 'form'>;
/** One in which the reader types. */
type TypedControl = NamedControl & Pick<InputHTMLAttributes, 'placeholder'>;

export const Button = ButtonBase as unknown as WithNativeAttributes<typeof ButtonBase, ButtonHTMLAttributes, NativeElement<HTMLButtonElement>>;
export const Checkbox = CheckboxBase as unknown as WithNativeAttributes<typeof CheckboxBase, CheckedInput, NativeElement<HTMLInputElement>>;
export const Radio = RadioBase as unknown as WithNativeAttributes<typeof RadioBase, CheckedInput, NativeElement<HTMLInputElement>, 'indeterminate'>;
export const Switch = SwitchBase as unknown as WithNativeAttributes<typeof SwitchBase, CheckedInput, NativeElement<HTMLInputElement>, 'indeterminate'>;
export const TextField = TextFieldBase as unknown as WithNativeAttributes<typeof TextFieldBase, InputHTMLAttributes, NativeElement<HTMLInputElement>, 'options'>;
export const Textarea = TextareaBase as unknown as WithNativeAttributes<typeof TextareaBase, TextareaHTMLAttributes, NativeElement<HTMLTextAreaElement>, 'options'>;
export const Select = SelectBase as unknown as WithNativeAttributes<typeof SelectBase, SelectHTMLAttributes, NativeElement<HTMLSelectElement>>;
export const FileUpload = FileUploadBase as unknown as WithNativeAttributes<typeof FileUploadBase, FileInput, NativeElement<HTMLInputElement>>;

export const IconButton = IconButtonBase as unknown as WithNativeAttributes<typeof IconButtonBase, Omit<ButtonHTMLAttributes, 'aria-label'>, NativeElement<HTMLButtonElement>>;

export const PasswordField = PasswordFieldBase as unknown as WithNativeAttributes<typeof PasswordFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const SearchField = SearchFieldBase as unknown as WithNativeAttributes<typeof SearchFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const NumberField = NumberFieldBase as unknown as WithNativeAttributes<typeof NumberFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const Slider = SliderBase as unknown as WithNativeAttributes<typeof SliderBase, FixedInput, NativeElement<HTMLInputElement>>;
export const PinInput = PinInputBase as unknown as WithNativeAttributes<typeof PinInputBase, TypedControl, NativeElement<HTMLInputElement>>;
export const TagInput = TagInputBase as unknown as WithNativeAttributes<typeof TagInputBase, TypedControl, NativeElement<HTMLInputElement>>;
export const MultiSelect = MultiSelectBase as unknown as WithNativeAttributes<typeof MultiSelectBase, TypedControl, NativeElement<HTMLFieldSetElement>>;
export const FileDropzone = FileDropzoneBase as unknown as WithNativeAttributes<typeof FileDropzoneBase, NamedControl, NativeElement<HTMLInputElement>>;

export const Combobox = ComboboxBase as unknown as WithNativeAttributes<typeof ComboboxBase, TypedControl, NativeElement<HTMLInputElement> & Overlay>;

export const DatePicker = DatePickerBase as unknown as WithNativeAttributes<typeof DatePickerBase, TypedControl & Pick<InputHTMLAttributes, 'autocomplete'>, NativeElement<HTMLInputElement>>;

export const NavigationDrawer = NavigationDrawerBase as unknown as WithNativeAttributes<typeof NavigationDrawerBase, Pick<HTMLAttributes, 'id'>, ModalOverlay>;

// class and style go to the root span; every other native attribute and listener goes to the button.
export const CopyButton = CopyButtonBase as unknown as WithNativeAttributes<typeof CopyButtonBase, Omit<ButtonHTMLAttributes, 'type' | 'aria-label'>, NativeElement<HTMLButtonElement>>;
// Every native attribute reaches the nav; aria-label or aria-labelledby names it in place of label.
export const SideNavigation = SideNavigationBase as WithNativeAttributes<typeof SideNavigationBase, HTMLAttributes>;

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
export const ConfirmDialog = ConfirmDialogBase as unknown as WithExposed<typeof ConfirmDialogBase, ModalOverlay>;
export const DialogRoot = DialogRootBase as unknown as WithExposed<typeof DialogRootBase, ModalOverlay>;
export const DrawerRoot = DrawerRootBase as unknown as WithExposed<typeof DrawerRootBase, ModalOverlay>;
export const DialogClose = DialogCloseBase as unknown as WithNativeAttributes<typeof DialogCloseBase, Omit<ButtonHTMLAttributes, 'type'>, NativeElement<HTMLButtonElement>>;
export const Popover = PopoverBase as unknown as WithExposed<typeof PopoverBase, NativeElement & Overlay>;
export const Menu = MenuBase as unknown as WithExposed<typeof MenuBase, NativeElement & Overlay>;
export const Calendar = CalendarBase as unknown as WithNativeAttributes<typeof CalendarBase, NamedControl, NativeElement>;
export const ConfirmationPanel = ConfirmationPanelBase as unknown as WithExposed<typeof ConfirmationPanelBase, NativeElement>;
export const Link = LinkBase as unknown as WithExposed<typeof LinkBase, NativeElement<HTMLAnchorElement>>;
export const Card = CardBase as unknown as WithExposed<typeof CardBase, NativeElement>;
export const PageHeader = PageHeaderBase as unknown as WithExposed<typeof PageHeaderBase, NativeElement>;
export const Collapsible = CollapsibleBase as unknown as WithExposed<typeof CollapsibleBase, NativeElement<HTMLDetailsElement>>;
export const FilterGroup = FilterGroupBase as unknown as WithExposed<typeof FilterGroupBase, NativeElement<HTMLDetailsElement>>;
export const Tabs = TabsBase as unknown as WithExposed<typeof TabsBase, NativeElement>;
export const TreeView = TreeViewBase as unknown as WithExposed<typeof TreeViewBase, NativeElement>;
export const Rating = RatingBase as unknown as WithNativeAttributes<typeof RatingBase, FieldsetHTMLAttributes, NativeElement<HTMLFieldSetElement>>;
export const RangeSlider = RangeSliderBase as unknown as WithExposed<typeof RangeSliderBase, NativeElement<HTMLFieldSetElement>>;
export const Feedback = FeedbackBase as unknown as WithExposed<typeof FeedbackBase, NativeElement>;
// With `multiple` the value is a list and without it a string, so a strict template takes a string ref or a list ref.
type Chosen<Multiple extends boolean, List> = Multiple extends true ? List : string;
type ToggleGroupProps<Multiple extends boolean> = Omit<InstanceType<typeof ToggleGroupBase>['$props'], 'multiple' | 'modelValue' | 'defaultValue' | 'onUpdate:modelValue'> & {
  multiple?: Multiple; modelValue?: Chosen<Multiple, readonly string[]>; defaultValue?: Chosen<Multiple, readonly string[]>; 'onUpdate:modelValue'?: (value: Chosen<Multiple, string[]>) => unknown;
};
type WithMultiple<Component extends AnyComponent, Exposed> = Pick<Component, keyof Component> &
  (new <Multiple extends boolean = false>(props: ToggleGroupProps<Multiple>, ...rest: ConstructorParameters<Component>) => Omit<InstanceType<Component>, '$props'> & Exposed & { $props: ToggleGroupProps<Multiple> });
export const ToggleGroup = ToggleGroupBase as unknown as WithMultiple<typeof ToggleGroupBase, NativeElement<HTMLFieldSetElement>>;
export const ResultsView = ResultsViewBase as unknown as WithExposed<typeof ResultsViewBase, NativeElement>;
