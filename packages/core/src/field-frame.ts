import { hasText } from './text.js';

/** What stands around a control or a group. The content is a text, in React any node. */
export interface FieldDecoration<Content = string> { label?: Content; hint?: Content; error?: Content; required?: boolean }
export type FieldSize = 'sm' | 'md' | 'lg';
export type FieldVariant = 'outline' | 'filled';
interface FieldValues { required?: boolean; disabled?: boolean; readOnly?: boolean; size?: FieldSize; variant?: FieldVariant }
/** What a Field says to the control inside it. */
export interface FieldState extends FieldValues { id: string; labelId?: string; describedBy?: string; invalid?: boolean }
/** What a control says of itself. */
export interface ControlState<Invalid = unknown> extends Omit<FieldValues, 'required'> { id?: string; 'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string; 'aria-invalid'?: Invalid }
export interface FieldFacts {
  /** The Field around the control. */
  field?: FieldState;
  /** The id of a control for which neither the application nor a Field has one. */
  generated: string;
  /** A submission failed on the control, and it is not valid yet. */
  failed?: boolean;
  /** A fieldset: its legend names it, and has no id. One of radio buttons is a `radiogroup`: its legend names it by an id,
   * because how a browser treats the legend of another role is its own matter, and its frame has the role. */
  group?: boolean | 'radiogroup';
  /** A part of the component that describes the control, such as the value in words. The id of the part is `{id}-{part}`. */
  part?: string | false;
}
/** What the frame hands to its control, each as it is in the end: the own value, else that of the Field, else the default. */
export interface FieldControl<Invalid = unknown> {
  id: string;
  describedBy?: string;
  /** The value of aria-invalid. */
  invalid?: Invalid | true;
  /** The ids that name the control, for a part beside it such as a list: its aria-labelledby, else its own label, else that of the Field. */
  labelId?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  size: FieldSize;
  variant: FieldVariant;
}
export interface FieldFrame<Content = string, Invalid = unknown> extends FieldControl<Invalid> {
  /** The aria-labelledby of the control itself, which has none beside a label of its own. */
  labelledBy?: string;
  /** False when nothing names the control. */
  named: boolean;
  failed: boolean;
  /** The id that the application or the Field gave; undefined when it is the generated one. */
  givenId?: string;
  /** The role of the fieldset, which also has aria-required then. Its radio buttons have the native `required`. */
  role?: 'radiogroup';
  /** What is drawn around the control. An empty text is undefined, and then there is no element for it. */
  parts: { label?: Content; labelId?: string; hint?: Content; hintId: string; error?: Content; errorId: string; errorRole?: 'alert' };
}

/** One list of ids from several, in their order and without duplicates; undefined when it is empty. */
export function joinIds(...values: (string | null | undefined | false)[]): string | undefined {
  return [...new Set(values.flatMap(value => value ? value.trim().split(/\s+/) : []))].filter(Boolean).join(' ') || undefined;
}
const written = <T>(content: T): T | undefined => hasText(content) ? content : undefined;

/** Whether the application writes a label, a hint or an error in `given`, an empty one included. The control then has its frame
 * from the first render on: one that came with the first message would replace the control and take its focus and its text.
 * Inside a Field an undefined label is none, because the Field names the control. */
export const isDecorated = (given: object, inField: boolean): boolean =>
  'hint' in given || 'error' in given || 'label' in given && (given.label !== undefined || !inField);

/** The one rule of a labelled control: from what stands around it, its own state and the Field around it follow its id, its
 * name, its description, its state and the ids of its parts (CONTRACT.md "Accessible names", "Validation state and messages").
 * The adapters draw what it returns. */
export function resolveField<Content = string, Invalid = unknown>(decoration: FieldDecoration<Content>, own: ControlState<Invalid>, { field, generated, failed = false, group, part }: FieldFacts): FieldFrame<Content, Invalid> {
  const givenId = own.id ?? field?.id, id = givenId ?? generated;
  // Inside a Field the control can take its id, and the ids of the label, the hint and the error of the Field stay with it.
  const prefix = field ? generated : id, hintId = `${prefix}-hint`, errorId = `${prefix}-error`;
  const label = written(decoration.label), hint = written(decoration.hint), error = written(decoration.error);
  const role = group === 'radiogroup' ? group : undefined;
  const labelId = label === undefined || group && !role ? undefined : `${prefix}-${role ? 'legend' : 'label'}`;
  const ariaLabel = hasText(own['aria-label']), ariaLabelledby = written(own['aria-labelledby']);
  const disabled = own.disabled ?? field?.disabled;
  // `true` marks the control without a message.
  const erroneous = error !== undefined || decoration.error as unknown === true;
  // An own label names the control through its `for`. The label of a Field also names what `for` cannot reach: a group, or a control with an id of its own.
  const labelledBy = ariaLabelledby ?? (ariaLabel ? undefined : label === undefined ? field?.labelId : role && labelId);
  return {
    id, givenId, role, failed, labelledBy, disabled,
    labelId: labelledBy ?? (ariaLabel ? undefined : labelId),
    named: ariaLabel || label !== undefined || labelledBy !== undefined,
    describedBy: joinIds(own['aria-describedby'], field?.describedBy, part && `${id}-${part}`, hint !== undefined && hintId, error !== undefined && errorId),
    // A disabled control is not validated: only what the application says of it counts.
    invalid: erroneous || field?.invalid || failed && !disabled ? true : own['aria-invalid'],
    required: decoration.required ?? field?.required, readOnly: own.readOnly ?? field?.readOnly,
    size: own.size ?? field?.size ?? 'md', variant: own.variant ?? field?.variant ?? 'outline',
    parts: { label, labelId, hint, hintId, error, errorId },
  };
}

/** The frame of a control whose value breaks a rule that the component checks itself. The message is an alert in the place of
 * the application's `error`, which wins and has no role. A disabled control is not validated. With `marks` false the frame
 * is not invalid itself: DateFields marks the input to correct, not its group. */
export function reportViolation<Frame extends FieldFrame<unknown>>(frame: Frame, message?: Frame['parts']['error'], marks = true): Frame {
  if (frame.disabled) return frame;
  const { parts } = frame, error = parts.error === undefined ? written(message) : undefined, reported = marks ? { ...frame, invalid: true } : frame;
  return error === undefined ? reported : { ...reported, describedBy: joinIds(frame.describedBy, parts.errorId), parts: { ...parts, error, errorRole: 'alert' } };
}
