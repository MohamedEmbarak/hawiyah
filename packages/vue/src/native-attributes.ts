import type {ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes} from 'vue';
import {Button as ButtonBase, Checkbox as CheckboxBase, Radio as RadioBase, Switch as SwitchBase, TextField as TextFieldBase, Textarea as TextareaBase, Select as SelectBase, FileUpload as FileUploadBase} from './forms.js';
import {IconButton as IconButtonBase} from './content.js';
import {PasswordField as PasswordFieldBase, SearchField as SearchFieldBase, NumberField as NumberFieldBase, Slider as SliderBase, PinInput as PinInputBase, TagInput as TagInputBase, MultiSelect as MultiSelectBase, FileDropzone as FileDropzoneBase} from './controls.js';
import {Combobox as ComboboxBase} from './interactive.js';
import {DatePicker as DatePickerBase} from './calendar.js';
import {NavigationDrawer as NavigationDrawerBase} from './navigation-drawer.js';
import {CopyButton as CopyButtonBase} from './copy-button.js';
import {SideNavigation as SideNavigationBase} from './side-navigation.js';
import type {FieldsetHTMLAttributes} from 'vue';
import {RadioGroup as RadioGroupBase} from './radio-group.js';
import {CheckboxGroup as CheckboxGroupBase} from './checkbox-group.js';
import {ErrorSummary as ErrorSummaryBase} from './error-summary.js';

// Vue forwards $attrs at runtime. Describe those native attributes to template
// checkers without turning them into runtime props or consuming DOM listeners.
export type WithNativeAttributes<Component extends new (...args: never[]) => {$props: object}, Attributes> =
  Pick<Component, keyof Component> &
  (new (...args: ConstructorParameters<Component>) => InstanceType<Component> & {
    $props: InstanceType<Component>['$props'] & Omit<Attributes, keyof InstanceType<Component>['$props']>;
  });

type FixedInput = Omit<InputHTMLAttributes, 'type' | 'value'>;
type CheckedInput = Omit<FixedInput, 'checked'>;
type FileInput = Omit<FixedInput, 'files'>;
type NamedControl = Pick<InputHTMLAttributes, 'name'>;

export const Button = ButtonBase as WithNativeAttributes<typeof ButtonBase, ButtonHTMLAttributes>;
export const Checkbox = CheckboxBase as WithNativeAttributes<typeof CheckboxBase, CheckedInput>;
export const Radio = RadioBase as WithNativeAttributes<typeof RadioBase, CheckedInput>;
export const Switch = SwitchBase as WithNativeAttributes<typeof SwitchBase, CheckedInput>;
export const TextField = TextFieldBase as WithNativeAttributes<typeof TextFieldBase, InputHTMLAttributes>;
export const Textarea = TextareaBase as WithNativeAttributes<typeof TextareaBase, TextareaHTMLAttributes>;
export const Select = SelectBase as WithNativeAttributes<typeof SelectBase, SelectHTMLAttributes>;
export const FileUpload = FileUploadBase as WithNativeAttributes<typeof FileUploadBase, FileInput>;

export const IconButton = IconButtonBase as WithNativeAttributes<typeof IconButtonBase, Omit<ButtonHTMLAttributes, 'aria-label'>>;

export const PasswordField = PasswordFieldBase as WithNativeAttributes<typeof PasswordFieldBase, FixedInput>;
export const SearchField = SearchFieldBase as WithNativeAttributes<typeof SearchFieldBase, FixedInput>;
export const NumberField = NumberFieldBase as WithNativeAttributes<typeof NumberFieldBase, FixedInput>;
export const Slider = SliderBase as WithNativeAttributes<typeof SliderBase, FixedInput>;
export const PinInput = PinInputBase as WithNativeAttributes<typeof PinInputBase, NamedControl>;
export const TagInput = TagInputBase as WithNativeAttributes<typeof TagInputBase, NamedControl>;
export const MultiSelect = MultiSelectBase as WithNativeAttributes<typeof MultiSelectBase, NamedControl>;
export const FileDropzone = FileDropzoneBase as WithNativeAttributes<typeof FileDropzoneBase, NamedControl>;

export const Combobox = ComboboxBase as WithNativeAttributes<typeof ComboboxBase, NamedControl>;

export const DatePicker = DatePickerBase as WithNativeAttributes<typeof DatePickerBase, Pick<InputHTMLAttributes, 'id' | 'name' | 'form' | 'autocomplete'>>;

export const NavigationDrawer = NavigationDrawerBase as WithNativeAttributes<typeof NavigationDrawerBase, Pick<HTMLAttributes, 'id'>>;

// class and style go to the root span; every other native attribute and listener goes to the button.
export const CopyButton = CopyButtonBase as WithNativeAttributes<typeof CopyButtonBase, Omit<ButtonHTMLAttributes, 'type' | 'aria-label'>>;
// Every native attribute reaches the nav; aria-label or aria-labelledby names it in place of label.
export const SideNavigation = SideNavigationBase as WithNativeAttributes<typeof SideNavigationBase, HTMLAttributes>;

import type {FieldsetHTMLAttributes} from 'vue';
import {DateFields as DateFieldsBase} from './date-fields.js';
import {IdentifierField as IdentifierFieldBase} from './identifier-field.js';
// Every native attribute reaches the fieldset; aria-label or aria-labelledby names it in place of label.
export const DateFields = DateFieldsBase as WithNativeAttributes<typeof DateFieldsBase, FieldsetHTMLAttributes>;
// The component writes dir, inputmode, spellcheck and autocapitalize itself, and the format takes the place of the native
// constraints: a maxlength would cut a pasted text. Every other native attribute reaches the input.
export const IdentifierField = IdentifierFieldBase as WithNativeAttributes<typeof IdentifierFieldBase, Omit<FixedInput, 'dir' | 'inputmode' | 'spellcheck' | 'autocapitalize' | 'maxlength' | 'minlength' | 'pattern' | 'min' | 'max' | 'step'>>;
// Every native attribute reaches the fieldset; aria-label or aria-labelledby names it in place of label.
export const RadioGroup = RadioGroupBase as WithNativeAttributes<typeof RadioGroupBase, FieldsetHTMLAttributes>;
export const CheckboxGroup = CheckboxGroupBase as WithNativeAttributes<typeof CheckboxGroupBase, FieldsetHTMLAttributes>;
// Every native attribute reaches the root; title is the heading of the summary, never a tooltip.
export const ErrorSummary = ErrorSummaryBase as WithNativeAttributes<typeof ErrorSummaryBase, HTMLAttributes>;
