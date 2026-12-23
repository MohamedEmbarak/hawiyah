import { booleanAttribute, Component, ElementRef, inject, Input, signal, ViewChild } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { bindTooltipBubble, hasText } from '@hawiyah/core/internal';
import { HwButtonRoot } from './button-root';
import type { HwButtonVariant } from './button-root';
import { hostHasName, injectHostAttribute } from './host-attributes';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { injectIsBrowser } from './platform';
import { HwTexts } from './text';
import { HwTooltipTriggerDirective } from './tooltip';

/** A button that is an icon alone. The host is the application's own button or anchor, so what a native one does, and every
 * directive for one, is there: a form, hwMenuTrigger, hwPopoverTrigger, a router. An aria-label or aria-labelledby that the
 * application writes on it names it, else `label`. */
@Component({selector: 'button[hwIconButton],a[hwIconButton]', exportAs: 'hwIconButton', standalone: true, imports: [HwIconComponent], providers: [{provide: HwButtonRoot, useExisting: HwIconButtonComponent}], host: {class: 'hw-icon-button', '[attr.data-shape]': 'shape'}, template: `<span aria-hidden="true">@if (icon) {<hw-icon [name]="icon" />} @else {<ng-content />}@if (badge || words) {<span class="hw-indicator-mark" aria-hidden="true" [attr.data-dot]="badge ? null : ''">{{ badge }}</span>}</span>@if (words) {<span [id]="id + '-badge'" hidden>{{ words }}</span>}@if (tooltip && !ownTooltip && shownName()) {<span #bubble class="hw-tooltip hw-icon-button-tooltip" aria-hidden="true" [attr.data-placement]="tooltipPlacement" hidden>{{ shownName() }}</span>}@if (external && !native) {<span [id]="id + '-external'" hidden>{{ texts.need('externalLabel', externalLabel, 'external is set') }}</span>}`})
export class HwIconButtonComponent extends HwButtonRoot implements OnDestroy {
  @Input() override variant: HwButtonVariant = 'ghost';
  /** The name of the button. Required unless the host carries aria-label or aria-labelledby. */
  @Input() label = '';
  /** A packaged icon. An own drawing is the content instead. */
  @Input() icon?: IconName;
  @Input() shape?: 'square' | 'circle';
  /** Shows the name in a bubble while the pointer rests on the button or it has the keyboard focus; `false` where the same
   * words stand beside the button. With hwTooltipTrigger on the button only that tooltip shows. */
  @Input({transform: booleanAttribute}) tooltip = true;
  /** The side of the button on which the bubble is tried first: "top" unless it is given. */
  @Input() tooltipPlacement?: 'top' | 'bottom' | 'start' | 'end';
  /** A short text on the corner of the icon, such as "3" or "99+". */
  @Input() badge = '';
  /** The words of the mark, such as "3 unread notifications", which the name of the button takes in after `label`. Required
   * with `badge`; alone they draw a dot. */
  @Input() badgeLabel = '';
  protected readonly texts = new HwTexts('hwIconButton');
  protected readonly ownTooltip = Boolean(inject(HwTooltipTriggerDirective, {self: true, optional: true}));
  private readonly inBrowser = injectIsBrowser();
  private readonly generatedId = injectId('hw-button');
  private readonly name = injectHostAttribute('aria-label');
  /** The words of the bubble. A signal, because an aria-label that the application binds on the button changes no input. */
  protected readonly shownName = signal('');
  private readonly description = injectHostAttribute('aria-describedby');
  private readonly names = injectHostAttribute('aria-labelledby');
  private readonly ownId = injectHostAttribute('id');
  private bound?: { bubble: HTMLElement; destroy(): void };
  @ViewChild('bubble') protected set bubble(reference: ElementRef<HTMLElement> | undefined) {
    const bubble = reference?.nativeElement;
    if (!this.inBrowser || bubble === this.bound?.bubble) return;
    this.bound?.destroy(); this.bound = bubble && { bubble, ...bindTooltipBubble(bubble, () => this.tooltipPlacement) };
  }
  protected get id(): string { return this.element.id || this.generatedId; }
  protected get words(): string | null { return hasText(this.badge) ? this.texts.need('badgeLabel', this.badgeLabel, 'badge is given') : this.texts.own('badgeLabel', this.badgeLabel); }
  override ngDoCheck(): void {
    super.ngDoCheck();
    this.name.offer(this.label || null);
    if (!this.label && !hostHasName(this.element)) this.texts.need('label', this.label);
    this.shownName.set(this.label || (this.element.getAttribute('aria-label') ?? ''));
    // The number is a visible text, so the name has to hold it: the button names itself, whose aria-label counts, and the words.
    const words = this.words;
    this.ownId.offer(words ? this.generatedId : null);
    this.names.add([words && `${this.id}-badge`], this.id);
    this.description.add([this.external && !this.native && `${this.id}-external`]);
  }
  ngOnDestroy(): void { this.bound?.destroy(); }
}
