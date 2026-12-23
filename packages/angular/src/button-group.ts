import { booleanAttribute, Component, ElementRef, inject, Input, signal } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { HW_BUTTON_DEFAULTS } from './button-context';
import type { HwButtonDefaults } from './button-context';
import { hostHasName, injectHostAttribute } from './host-attributes';
import { HwTexts } from './text';

/** The host is the group. role and aria-label are written only while the component has a value for them: an aria-label or
 * aria-labelledby the application writes on the host names the group when `label` is not given. */
@Component({selector: 'hw-button-group', exportAs: 'hwButtonGroup', standalone: true, providers: [{provide: HW_BUTTON_DEFAULTS, useFactory: () => inject(HwButtonGroupComponent).defaults}], host: {class: 'hw-button-group', '[attr.data-variant]': 'variant', '[attr.data-orientation]': 'orientation', '[attr.data-narrow-layout]': "narrowLayout === 'stack' ? 'stack' : null", '[attr.data-on-color]': 'onColor'}, template: `<ng-content />`})
export class HwButtonGroupComponent implements DoCheck {
  private readonly ownSize = signal<'sm' | 'md' | 'lg' | undefined>(undefined);
  private readonly ownDisabled = signal(false);
  /** Name of the group. Required unless the host carries aria-label or aria-labelledby. */
  @Input() label = '';
  /** "attached" joins the buttons. Below 40rem a joined row with text becomes a joined column. */
  @Input() variant?: 'default' | 'attached';
  @Input() orientation?: 'horizontal' | 'vertical';
  /** Below 40rem: "stack" puts the buttons below each other, each over the whole width. */
  @Input() narrowLayout: 'wrap' | 'stack' = 'wrap';
  /** The size of the buttons that have none of their own. */
  @Input() set size(value: 'sm' | 'md' | 'lg' | undefined) { this.ownSize.set(value); }
  get size(): 'sm' | 'md' | 'lg' | undefined { return this.ownSize(); }
  /** Every button in the group is unavailable, whatever it says itself. */
  @Input({transform: booleanAttribute}) set disabled(value: boolean) { this.ownDisabled.set(value); }
  get disabled(): boolean { return this.ownDisabled(); }
  /** The group stands on a coloured or dark surface, and its buttons take their colours from it. */
  @Input({transform: (value: unknown) => value == null ? undefined : booleanAttribute(value)}) onColor?: boolean;
  private readonly around = inject(HW_BUTTON_DEFAULTS, {skipSelf: true, optional: true});
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly role = injectHostAttribute('role');
  private readonly name = injectHostAttribute('aria-label');
  protected readonly texts = new HwTexts('hw-button-group');
  /** @internal */
  readonly defaults: HwButtonDefaults = {
    size: () => this.ownSize() ?? this.toolbar?.size(),
    disabled: () => this.ownDisabled() || Boolean(this.toolbar?.disabled()),
    focusableWhenDisabled: () => Boolean(this.toolbar?.focusableWhenDisabled()),
  };
  private get toolbar(): HwButtonDefaults | undefined { return this.around?.toolbar ? this.around : undefined; }
  ngDoCheck(): void { this.role.set('group'); this.name.set(this.label || null); if (!this.label && !hostHasName(this.host)) this.texts.need('label', this.label); }
}
