import { booleanAttribute, ChangeDetectorRef, Component, Directive, forwardRef, inject, InjectionToken, Input } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { resolveField, splitDateMessage } from '@hawiyah/core/internal';
import type { FieldFacts, FieldFrame, FieldSize, FieldState, FieldVariant } from '@hawiyah/core/internal';
import { forwardedAriaHost } from './host-attributes';
import { injectId } from './ids';
import type { HwTexts } from './text';

/** What an hw-field offers to the Hawiyah value control declared inside it, and to application-written controls. */
export interface HwFieldContext { readonly controlId: string; readonly label: string; readonly labelId: string | null; readonly descriptionIds: string | null; readonly required: boolean; readonly invalid: boolean }
export const HW_FIELD = new InjectionToken<HwFieldContext>('HW_FIELD');
/** An hw-field has no inputs for the last four yet. A control follows them as soon as the context holds them. */
type FieldAround = HwFieldContext & Pick<FieldState, 'disabled' | 'readOnly' | 'size' | 'variant'>;

/** What the control receives: id, describedBy, invalid, labelId, required, disabled, readOnly, size and variant, and what the frame draws. */
export type HwFieldFrame = FieldFrame<string, true> & {
  /** The component's own message can hold ISO dates: each is isolated left to right, because Arabic text reorders its parts. */
  dated?: boolean;
};
interface ControlFacts extends Partial<Pick<FieldFacts, 'group' | 'part' | 'failed'>>, Pick<HwFieldFrame, 'dated'> {
  /** The texts of a component that must have an accessible name: a missing one is reported under its name. */
  texts?: HwTexts;
}

const same = (a: Record<string, unknown>, b: Record<string, unknown>): boolean => Object.keys({ ...a, ...b }).every(key => Object.is(a[key], b[key]) || key === 'parts' && same(a[key] as Record<string, unknown>, b[key] as Record<string, unknown>));
/** The former frame while the new one says the same, so that the frame around a control is rendered only after a change. */
const keep = (held: HwFieldFrame | undefined, next: HwFieldFrame): HwFieldFrame => held && same({ ...held }, { ...next }) ? held : next;

/** What stands around a control, and its state. A control extends it, hands `frame` to hw-field-frame, hw-choice-frame or
 * hw-group-frame and draws none of it itself: an input that is added here, to `resolveFrame` and to the frames below is on
 * every control of the library.
 * aria-label, aria-labelledby, aria-describedby and aria-invalid written on the host are inputs: they reach the
 * native control (the fieldset of a group) and are removed from the wrapper element.
 * Generated ids are the same on the server and after hydration; pass controlId for an application-owned identifier. */
@Directive({ host: forwardedAriaHost })
export abstract class HwDecoratedControl implements DoCheck {
  private readonly generatedId = injectId('hw-control');
  private givenId: string | null = null;
  protected readonly changeDetector = inject(ChangeDetectorRef);
  /** The surrounding hw-field of the same template; a control inside another component's view has none. */
  private readonly context = inject(HW_FIELD, {optional: true, host: true}) as FieldAround | null;
  /** The application's id, else the id of the surrounding hw-field, else a generated one. */
  @Input() set controlId(value: string | null | undefined) { this.givenId = value || null; }
  get controlId(): string { return this.givenId ?? this.context?.controlId ?? this.generatedId; }
  @Input() label = '';
  @Input() hint = '';
  @Input() error = '';
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input({alias: 'aria-invalid', transform: booleanAttribute}) ariaInvalid = false;
  // Required, disabled or read-only by itself or through the surrounding hw-field.
  private own = { required: false, disabled: false, readOnly: false };
  @Input({transform: booleanAttribute}) set required(value: boolean) { this.own.required = value; }
  get required(): boolean { return this.own.required || Boolean(this.context?.required); }
  @Input({transform: booleanAttribute}) set disabled(value: boolean) { this.own.disabled = value; }
  get disabled(): boolean { return this.own.disabled || Boolean(this.context?.disabled); }
  /** An input of the controls that can be read-only, which a native select and a file input cannot. */
  protected set readOnly(value: boolean) { this.own.readOnly = value; }
  protected get readOnly(): boolean { return this.own.readOnly || Boolean(this.context?.readOnly); }
  /** Inputs of the controls that have a density and a look. They have no default there: the frame applies it, after the ones of the field. */
  protected size?: FieldSize;
  protected variant?: string;
  /** A submission failed on this control (its `invalid` event); cleared once it is valid again or the form resets. */
  protected submissionInvalid = false;

  private held?: HwFieldFrame;
  /** The frame as it is now. A template reads it once: `@let field = frame;`. */
  protected get frame(): HwFieldFrame { return this.held = keep(this.held, this.resolveFrame()); }
  /** What stands around the control and its own state go in, and what it needs comes back. A component with a message of its own passes the result through reportViolation. */
  protected resolveFrame({ texts, dated, ...facts }: ControlFacts = {}): HwFieldFrame {
    const { label, hint, error, required } = this;
    const frame = resolveField<string, true>({ label, hint, error, required }, {
      id: this.givenId ?? undefined, 'aria-label': this.ariaLabel ?? undefined, 'aria-labelledby': this.ariaLabelledby ?? undefined, 'aria-describedby': this.ariaDescribedby ?? undefined, 'aria-invalid': this.ariaInvalid || undefined,
      disabled: this.disabled, readOnly: this.readOnly, size: this.size, variant: this.variant as FieldVariant | undefined,
    }, { field: this.around, generated: this.generatedId, failed: this.submissionInvalid, ...facts });
    if (texts && !frame.named) texts.need('label', label);
    return { ...frame, dated };
  }
  private get around(): FieldState | undefined {
    const { context } = this; if (!context) return undefined;
    const { controlId: id, required, invalid, disabled, readOnly, size, variant } = context;
    return { id, labelId: context.labelId ?? undefined, describedBy: context.descriptionIds ?? undefined, required, invalid, disabled, readOnly, size, variant };
  }
  private fieldState = '';
  // The control reads the surrounding field while it renders, but is checked only when it is marked: a change of what the
  // field says marks it. Runs in every pass of the parent view.
  ngDoCheck(): void {
    const { around, fieldState } = this; if (!around) return;
    const state = JSON.stringify(around); if (state === fieldState) return;
    this.fieldState = state; this.changeDetector.markForCheck();
    if (fieldState) this.fieldChanged();
  }
  /** The surrounding hw-field says something else now. A control that writes a validity of its own, or validates a form model, follows it here. */
  protected fieldChanged(): void {}
}

/** The attributes that the frame gives to the native control. */
export const controlAria = `[attr.aria-label]="ariaLabel" [attr.aria-labelledby]="field.labelledBy" [attr.aria-describedby]="field.describedBy" [attr.aria-invalid]="field.invalid"`;
/** A single native control reports focus and blur itself: the native events do not bubble to the host. */
export const controlFocus = `(focus)="focusEvents.emit($event)" (blur)="touch(); blurEvents.emit($event)"`;
/** A group reports focus entering and leaving its fieldset; moving between two options reports nothing. */
export const groupFocus = `(focusin)="entered($event)" (focusout)="left($event)"`;

/** The one required marker, last child of label.hw-label or legend.hw-label. */
const requiredMarker = `@if (field.required) {<span class="hw-required-marker" aria-hidden="true"> *</span>}`;
const hint = `@if (field.parts.hint; as hint) {<p class="hw-hint" [id]="field.parts.hintId">{{ hint }}</p>}`;
const error = `if (field.parts.error; as error) {<p class="hw-error" [id]="field.parts.errorId" [attr.role]="field.parts.errorRole">{{ error }}</p>}`;
/** The hint and the error alone, for hw-calendar and hw-tree-view: neither has a visible label, and a tree has no wrapper of its own. */
export const fieldMessages = `${hint}@${error}`;
const messages = `${hint}@if (dates; as parts) {<p class="hw-error" [id]="field.parts.errorId" role="alert">@for (part of parts; track $index) {@if (part.date) {<bdi dir="ltr">{{ part.text }}</bdi>} @else {<ng-container>{{ part.text }}</ng-container>}}</p>} @else ${error}`;
abstract class HwFrame {
  abstract field: HwFieldFrame;
  protected get dates() { const { dated, parts } = this.field; return dated && parts.errorRole && parts.error ? splitDateMessage(parts.error) : null; }
}
/** The frame around one control. It stands on the element that surrounds the control, so that a message which appears later never replaces the control. */
@Component({ selector: '[hw-field-frame]', standalone: true, template: `@if (field.parts.label; as label) {<label class="hw-label" [id]="field.parts.labelId" [for]="field.id">{{ label }}${requiredMarker}</label>}<ng-content />${messages}` })
export class HwFieldFrameComponent extends HwFrame { @Input({alias: 'hw-field-frame', required: true}) field!: HwFieldFrame; }
/** The frame of a checkbox and of a switch, whose label holds the control. Without `label` the control projects the text after itself. */
@Component({ selector: '[hw-choice-frame]', standalone: true, template: `<label class="hw-choice" [for]="field.id"><ng-content />{{ field.parts.label }}</label>${messages}` })
export class HwChoiceFrameComponent extends HwFrame { @Input({alias: 'hw-choice-frame', required: true}) field!: HwFieldFrame; }
/** The frame around a group of controls, which stands on their fieldset. Content marked as `[hwGroupEnd]` follows the messages. */
@Component({ selector: 'fieldset[hw-group-frame]', standalone: true, host: {'[attr.role]': 'field.role', '[disabled]': 'field.disabled', '[attr.aria-required]': 'field.role && field.required || null', '[attr.aria-labelledby]': 'field.labelledBy', '[attr.aria-describedby]': 'field.describedBy', '[attr.aria-invalid]': 'field.invalid'}, template: `@if (field.parts.label; as label) {<legend class="hw-label" [class.hw-sr-only]="labelHidden" [attr.id]="field.parts.labelId">{{ label }}${requiredMarker}</legend>}<ng-content />${messages}<ng-content select="[hwGroupEnd]" />` })
export class HwGroupFrameComponent extends HwFrame {
  @Input({alias: 'hw-group-frame', required: true}) field!: HwFieldFrame;
  /** Hides the legend visually; it stays the accessible name of the group. */
  @Input() labelHidden = false;
}

/** Wraps one control with its label, hint and error. A Hawiyah value control declared inside it takes the field's id
 * and is named, described, required and invalid through it; a native control is bound through a template reference. */
@Component({ selector: 'hw-field', exportAs: 'hwField', standalone: true, imports: [HwFieldFrameComponent], host: forwardedAriaHost, providers: [{ provide: HW_FIELD, useExisting: forwardRef(() => HwFieldComponent) }], template: `<div class="hw-field" [hw-field-frame]="frame"><ng-content /></div>` })
export class HwFieldComponent implements HwFieldContext {
  @Input() controlId = injectId('hw-field');
  @Input() label = '';
  @Input() hint = '';
  @Input() error = '';
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input({transform: booleanAttribute}) required = false;
  private held?: HwFieldFrame;
  protected get frame(): HwFieldFrame {
    const { controlId, label, hint, error, required } = this;
    return this.held = keep(this.held, resolveField<string, true>({ label, hint, error, required }, { 'aria-describedby': this.ariaDescribedby ?? undefined }, { generated: controlId }));
  }
  get labelId(): string | null { return this.frame.labelId ?? null; }
  get invalid(): boolean { return Boolean(this.frame.invalid); }
  get descriptionIds(): string | null { return this.frame.describedBy ?? null; }
}
