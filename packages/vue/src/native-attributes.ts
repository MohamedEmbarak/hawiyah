import type {ButtonHTMLAttributes, FieldsetHTMLAttributes, HTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes} from 'vue';
import {Button as ButtonBase, Checkbox as CheckboxBase, Radio as RadioBase, Switch as SwitchBase, TextField as TextFieldBase, Textarea as TextareaBase, Select as SelectBase, FileUpload as FileUploadBase} from './forms.js';
import {IconButton as IconButtonBase} from './content.js';
import {PasswordField as PasswordFieldBase, SearchField as SearchFieldBase, NumberField as NumberFieldBase, Slider as SliderBase, PinInput as PinInputBase, TagInput as TagInputBase, MultiSelect as MultiSelectBase, FileDropzone as FileDropzoneBase} from './controls.js';
import {Combobox as ComboboxBase, Dialog as DialogBase} from './interactive.js';
import {Drawer as DrawerBase, Menu as MenuBase, Popover as PopoverBase, ToggleGroup as ToggleGroupBase} from './expansion-interactive.js';
import {Calendar as CalendarBase, DatePicker as DatePickerBase} from './calendar.js';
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
interface Focusable { focus(): void }
/** `element` is the native element that holds the control. */
interface NativeElement<Native extends Element> extends Focusable { readonly element: Native | null | undefined }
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

export const IconButton = IconButtonBase as unknown as WithNativeAttributes<typeof IconButtonBase, Omit<ButtonHTMLAttributes, 'aria-label'>, Focusable>;

export const PasswordField = PasswordFieldBase as unknown as WithNativeAttributes<typeof PasswordFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const SearchField = SearchFieldBase as unknown as WithNativeAttributes<typeof SearchFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const NumberField = NumberFieldBase as unknown as WithNativeAttributes<typeof NumberFieldBase, FixedInput, NativeElement<HTMLInputElement>>;
export const Slider = SliderBase as unknown as WithNativeAttributes<typeof SliderBase, FixedInput, NativeElement<HTMLInputElement>>;
export const PinInput = PinInputBase as unknown as WithNativeAttributes<typeof PinInputBase, NamedControl, NativeElement<HTMLInputElement>>;
export const TagInput = TagInputBase as unknown as WithNativeAttributes<typeof TagInputBase, NamedControl, NativeElement<HTMLInputElement>>;
export const MultiSelect = MultiSelectBase as WithNativeAttributes<typeof MultiSelectBase, NamedControl>;
export const FileDropzone = FileDropzoneBase as unknown as WithNativeAttributes<typeof FileDropzoneBase, NamedControl, NativeElement<HTMLInputElement>>;

export const Combobox = ComboboxBase as unknown as WithNativeAttributes<typeof ComboboxBase, NamedControl, NativeElement<HTMLInputElement> & Overlay>;

export const DatePicker = DatePickerBase as unknown as WithNativeAttributes<typeof DatePickerBase, Pick<InputHTMLAttributes, 'id' | 'name' | 'form' | 'autocomplete'>, NativeElement<HTMLInputElement>>;

export const NavigationDrawer = NavigationDrawerBase as unknown as WithNativeAttributes<typeof NavigationDrawerBase, Pick<HTMLAttributes, 'id'>, ModalOverlay>;

// class and style go to the root span; every other native attribute and listener goes to the button.
export const CopyButton = CopyButtonBase as unknown as WithNativeAttributes<typeof CopyButtonBase, Omit<ButtonHTMLAttributes, 'type' | 'aria-label'>, Focusable>;
// Every native attribute reaches the nav; aria-label or aria-labelledby names it in place of label.
export const SideNavigation = SideNavigationBase as WithNativeAttributes<typeof SideNavigationBase, HTMLAttributes>;

// Every native attribute reaches the fieldset; aria-label or aria-labelledby names it in place of label.
export const DateFields = DateFieldsBase as unknown as WithNativeAttributes<typeof DateFieldsBase, FieldsetHTMLAttributes, NativeElement<HTMLFieldSetElement>>;
// The component writes dir, inputmode, spellcheck and autocapitalize itself, and the format takes the place of the native
// constraints: a maxlength would cut a pasted text. Every other native attribute reaches the input.
export const IdentifierField = IdentifierFieldBase as unknown as WithNativeAttributes<typeof IdentifierFieldBase, Omit<FixedInput, 'dir' | 'inputmode' | 'spellcheck' | 'autocapitalize' | 'maxlength' | 'minlength' | 'pattern' | 'min' | 'max' | 'step'>, NativeElement<HTMLInputElement>>;
// Every native attribute reaches the fieldset; aria-label or aria-labelledby names it in place of label.
export const RadioGroup = RadioGroupBase as WithNativeAttributes<typeof RadioGroupBase, FieldsetHTMLAttributes>;
export const CheckboxGroup = CheckboxGroupBase as WithNativeAttributes<typeof CheckboxGroupBase, FieldsetHTMLAttributes>;
// Every native attribute reaches the root; title is the heading of the summary, never a tooltip.
export const ErrorSummary = ErrorSummaryBase as unknown as WithNativeAttributes<typeof ErrorSummaryBase, HTMLAttributes, Focusable>;

export const Dialog = DialogBase as unknown as WithExposed<typeof DialogBase, ModalOverlay>;
export const Drawer = DrawerBase as unknown as WithExposed<typeof DrawerBase, ModalOverlay>;
export const Popover = PopoverBase as unknown as WithExposed<typeof PopoverBase, Overlay>;
export const Menu = MenuBase as unknown as WithExposed<typeof MenuBase, Overlay>;
export const Calendar = CalendarBase as unknown as WithExposed<typeof CalendarBase, Focusable>;
export const ConfirmationPanel = ConfirmationPanelBase as unknown as WithExposed<typeof ConfirmationPanelBase, Focusable>;
// With `multiple` the value is a list and without it a string, so a strict template takes a string ref or a list ref.
type Chosen<Multiple extends boolean, List> = Multiple extends true ? List : string;
type ToggleGroupInstance = InstanceType<typeof ToggleGroupBase>;
type ToggleGroupProps<Multiple extends boolean> = Omit<ToggleGroupInstance['$props'], 'multiple' | 'modelValue' | 'defaultValue' | 'onUpdate:modelValue'> & {
  multiple?: Multiple; modelValue?: Chosen<Multiple, readonly string[]>; defaultValue?: Chosen<Multiple, readonly string[]>; 'onUpdate:modelValue'?: (value: Chosen<Multiple, string[]>) => unknown;
};
export const ToggleGroup = ToggleGroupBase as unknown as Pick<typeof ToggleGroupBase, keyof typeof ToggleGroupBase> &
  (new <Multiple extends boolean = false>(props: ToggleGroupProps<Multiple>, ...rest: ConstructorParameters<typeof ToggleGroupBase>) => Omit<ToggleGroupInstance, '$props'> & { $props: ToggleGroupProps<Multiple> });
export const ResultsView = ResultsViewBase as unknown as WithExposed<typeof ResultsViewBase, { focus(options?: FocusOptions): void }>;
