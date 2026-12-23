import { booleanAttribute, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';

const back = '<hw-icon name="arrow-left-01" />@if (showBackLabel && name) {<span class="hw-mobile-top-bar-back-label">{{ name }}</span>}';
// The input named title is not a native tooltip on the wrapper element.
@Component({ selector: 'hw-mobile-top-bar', exportAs: 'hwMobileTopBar', standalone: true, imports: [HwIconComponent], host: { '[attr.title]': 'null' }, template: `
  <header class="hw-mobile-top-bar" [attr.data-variant]="variant">
    <div class="hw-mobile-top-bar-leading"><ng-content select="[hwTopBarLeading]">@if (backHref) {@let name = texts.need('backLabel', backLabel, 'backHref is set');<a class="hw-mobile-top-bar-back" [href]="backHref" [attr.aria-label]="showBackLabel ? null : name">${back}</a>} @else if (hasBackListener()) {@let name = texts.need('backLabel', backLabel, 'a back listener is bound');<button type="button" class="hw-mobile-top-bar-back" [attr.aria-label]="showBackLabel ? null : name" (click)="backRequested.emit()">${back}</button>}</ng-content></div>
    <div class="hw-mobile-top-bar-copy">${headingTemplate('titleLevel', '{{ title }}', ' class="hw-mobile-top-bar-title"')}@if (subtitle) {<p class="hw-mobile-top-bar-subtitle">{{ subtitle }}</p>}</div>
    <div class="hw-mobile-top-bar-actions"><ng-content select="[hwTopBarActions]" /></div>
  </header>` })
export class HwMobileTopBarComponent {
  @Input({ required: true }) title = ''; @Input() subtitle = '';
  @Input() variant?: 'main' | 'internal'; @Input() headingLevel: HeadingLevel = 1;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 1); }
  /** Where the back link leads. It works without a script, so it wins over a (backRequested) listener; a router takes its click through `bindLinkNavigation`. */
  @Input() backHref = '';
  /** Name of the back link or button. Needed with backHref and with a (backRequested) listener. */
  @Input() backLabel = '';
  /** Prints backLabel beside the arrow. */
  @Input({ transform: booleanAttribute }) showBackLabel = false;
  protected readonly hasBackListener = signal(false);
  /** While it is bound the bar has a back button, for a step that has no address of its own. What it does is the application's: the bar never moves the history. */
  @Output() readonly backRequested: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasBackListener.set(observed));
  protected readonly texts = new HwTexts('hw-mobile-top-bar');
}
