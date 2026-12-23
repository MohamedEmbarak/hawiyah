'use client';
import { createContext, useContext, useId, useRef } from 'react';
import { isDecorated, resolveField } from '@hawiyah/core/internal';
import type { ControlState, FieldFacts, FieldFrame as Frame, FieldState } from '@hawiyah/core/internal';
import type { ComponentPropsWithRef, HTMLAttributes, ReactNode, RefObject } from 'react';
import { cx, text, useFailedSubmission, useFieldValueRef } from './shared.js';

/** What stands around a control. A control hands it to its frame and draws none of it itself: a member that is added here,
 * to `decorationNames` and to the frame below is on every control of the library. */
export interface FieldDecoration {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
}
const decorationNames: readonly string[] = ['label', 'hint', 'error', 'required'] satisfies (keyof FieldDecoration)[];
/** A form field that needs a name: its visible `label`, or an aria-label / aria-labelledby on the control. A type cannot see
 * the Field around a control: there the application writes `label={undefined}`, and the warning in development knows it. */
export type FieldName = { label: ReactNode } | { label?: ReactNode; 'aria-label': string } | { label?: ReactNode; 'aria-labelledby': string };
/** Density and look of a text control, rendered as data-size and data-variant. The native `size` is not offered. */
export interface FieldAppearance { size?: 'sm' | 'md' | 'lg'; variant?: 'outline' | 'filled' }
type AriaInvalid = HTMLAttributes<HTMLElement>['aria-invalid'];

/** Divides the props of a control into what stands around it and the rest. A prop that the application did not write is in
 * neither, so that the frame can tell it from one that is undefined. */
export function splitDecoration<Props extends FieldDecoration>(props: Props): [FieldDecoration, Omit<Props, keyof FieldDecoration>] {
  const decoration: Record<string, unknown> = {}, rest: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) (decorationNames.includes(name) ? decoration : rest)[name] = value;
  return [decoration, rest as Omit<Props, keyof FieldDecoration>];
}

/** What the Field around a control says to it. */
export const FieldContext = createContext<FieldState | undefined>(undefined);
/** What the control receives: id, describedBy, invalid, labelId, required, disabled, readOnly, size and variant, and what the layout draws. */
export type FieldFrame = Frame<ReactNode, AriaInvalid> & {
  /** The control stands in a frame: the application writes a label, a hint or an error. */
  decorated: boolean;
};
export interface ControlFacts extends Pick<FieldFacts, 'group' | 'part'> {
  /** The native control, or the fieldset of several: a failed submission on it makes the control invalid. A group that marks its own parts, such as DateFields, gives none. */
  element?: RefObject<Element | null>;
  /** The name of a component that must have an accessible name: a missing one is reported under it. */
  component?: string;
}
/** The frame of a control: what stands around it and its own props go in, and what it needs comes back. */
export function useFieldControl(decoration: FieldDecoration, own: ControlState<AriaInvalid>, { element, component, group, part }: ControlFacts = {}): FieldFrame {
  const field = useContext(FieldContext), generated = `hw-field-${useId()}`, failed = useFailedSubmission(element);
  const frame = resolveField(decoration, own, { field, generated, failed, group, part });
  if (component && !frame.named) text(component, 'label', decoration.label);
  return { ...frame, decorated: isDecorated(decoration, field !== undefined) };
}
/** The attributes that the frame gives to the native control, written after its own props. */
export const controlAttributes = ({ id, required, disabled, readOnly, labelledBy, describedBy, invalid }: FieldFrame) => ({ id, required, disabled, readOnly, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, 'aria-invalid': invalid });

/** The one required marker, last child of label.hw-label or legend.hw-label. */
const requiredMarker = <span className="hw-required-marker" aria-hidden="true"> *</span>;
const messages = ({ hint, hintId, error, errorId, errorRole }: FieldFrame['parts']) => <>
  {hint !== undefined && <p className="hw-hint" id={hintId}>{hint}</p>}
  {error !== undefined && <p className="hw-error" id={errorId} role={errorRole}>{error}</p>}
</>;
interface FieldBoxProps extends ComponentPropsWithRef<'div'> { field: Pick<FieldFrame, 'id' | 'required' | 'parts'>; choice?: boolean }
function FieldBox({ field: { id, required, parts }, choice, className, children, ...props }: FieldBoxProps) {
  return <div {...props} className={cx('hw-field', className)}>
    {choice ? <label className="hw-choice" htmlFor={id}>{children}{parts.label}</label> : <>
      {parts.label !== undefined && <label className="hw-label" htmlFor={id} id={parts.labelId}>{parts.label}{required && requiredMarker}</label>}
      {children}
    </>}
    {messages(parts)}
  </div>;
}

export interface FieldProps extends ComponentPropsWithRef<'div'>, FieldDecoration {
  controlId?: string;
}
/** A label and description provider for a single Hawiyah form control. */
export function Field({ controlId, ...all }: FieldProps) {
  const [decoration, props] = splitDecoration(all);
  const field = resolveField(decoration, { id: controlId }, { generated: `hw-field-${useId()}` }), { id, labelId, describedBy, required } = field;
  return <FieldContext.Provider value={{ id, labelId, describedBy, required, invalid: field.invalid === true }}><FieldBox {...props} field={field} /></FieldContext.Provider>;
}
/** The frame around one control. With `bare` a control that has neither label nor hint nor error stands without it, as an
 * InputGroup needs it. The wrapper stays once it is there: one that came or went with a message would replace the control and
 * take its focus and its text. With `choice` the label holds the control, as that of a checkbox does. */
export function FieldLayout({ bare = false, ...props }: FieldBoxProps & { field: FieldFrame; bare?: boolean }) {
  const framed = useRef(false); framed.current ||= !bare || props.field.decorated;
  if (!framed.current) return props.children;
  // The Field around the control belongs to the control alone, not to what the application puts inside it.
  return <FieldContext.Provider value={undefined}><FieldBox {...props} /></FieldContext.Provider>;
}
/** The frame around a group of controls, which is their fieldset. It has the generated id only where the group writes it, and no
 * readonly, which HTML gives to inputs alone. `end` follows the messages. */
export function GroupLayout({ field, labelHidden, readOnly: _readOnly, end, children, ...props }: ComponentPropsWithRef<'fieldset'> & { field: FieldFrame; labelHidden?: boolean; readOnly?: boolean; end?: ReactNode }) {
  const { required, disabled, parts } = field;
  return <FieldContext.Provider value={undefined}><fieldset {...props} role={props.role ?? field.role} id={props.id ?? field.givenId} disabled={disabled} aria-required={field.role && required || props['aria-required']} aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-invalid={field.invalid}>
    {parts.label !== undefined && <legend className={labelHidden ? 'hw-label hw-sr-only' : 'hw-label'} id={parts.labelId}>{parts.label}{required && requiredMarker}</legend>}
    {children}
    {messages(parts)}
    {end}
  </fieldset></FieldContext.Provider>;
}
/** The native input of a field, with the class that text controls share and a mark while it holds a value. */
export function InputControl(props: ComponentPropsWithRef<'input'>) {
  return <input {...props} ref={useFieldValueRef(props.ref)} className={cx('hw-input', props.className)} />;
}
