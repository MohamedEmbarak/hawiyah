import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import type { ConfirmationTone } from '@hawiyah/core';
import { confirmationIcons, hasText } from '@hawiyah/core/internal';
import { HwCopyButtonComponent } from './copy-button';
import { forwardedAriaHost } from './host-attributes';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HwTexts } from './text';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';

export type { ConfirmationTone } from '@hawiyah/core';

/** The outcome of a submission, its reference and what happens next (the projected content). Content marked
 * hwConfirmationActions renders last; the stylesheet hides either region while nothing is projected into it. The panel
 * never takes focus by itself: call focus() after navigation or after the panel replaced the form. */
@Component({
  selector: 'hw-confirmation-panel', exportAs: 'hwConfirmationPanel', standalone: true, imports: [HwCopyButtonComponent, HwIconComponent], host: { ...forwardedAriaHost, '[attr.title]': 'null' },
  template: `<section class="hw-confirmation" [attr.data-tone]="tone" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && hasText(title) ? titleId : null)" [attr.aria-describedby]="ariaDescribedby"><span class="hw-confirmation-icon"><hw-icon [name]="icons[tone]" /></span>@if (texts.need('title', title); as text) {@switch (titleLevel) {@case (2) {<h2 #heading class="hw-confirmation-title" [id]="titleId" tabindex="-1">{{ text }}</h2>}@case (3) {<h3 #heading class="hw-confirmation-title" [id]="titleId" tabindex="-1">{{ text }}</h3>}@case (4) {<h4 #heading class="hw-confirmation-title" [id]="titleId" tabindex="-1">{{ text }}</h4>}@case (5) {<h5 #heading class="hw-confirmation-title" [id]="titleId" tabindex="-1">{{ text }}</h5>}@case (6) {<h6 #heading class="hw-confirmation-title" [id]="titleId" tabindex="-1">{{ text }}</h6>}@default {<h1 #heading class="hw-confirmation-title" [id]="titleId" tabindex="-1">{{ text }}</h1>}}}@if (hasText(description)) {<p class="hw-confirmation-description">{{ description }}</p>}@if (referenceValue; as value) {<p class="hw-confirmation-reference">@if (texts.need('referenceLabel', referenceLabel, 'reference is given'); as label) {<span>{{ label }}</span>&ngsp;}<bdi class="hw-confirmation-reference-value">{{ value }}</bdi>@if (copyable) {<hw-copy-button [text]="value" [label]="copyLabel" [copiedMessage]="texts.shared('copiedMessage', copiedMessage) ?? ''" [failedMessage]="texts.shared('failedMessage', failedMessage) ?? ''" />}</p>}<div class="hw-confirmation-content"><ng-content /></div><div class="hw-confirmation-actions"><ng-content select="[hwConfirmationActions]" /></div></section>`,
})
export class HwConfirmationPanelComponent {
  /** Written on the host, these reach the section; the host keeps none of them. */
  @Input({ alias: 'aria-label' }) ariaLabel: string | null = null;
  @Input({ alias: 'aria-labelledby' }) ariaLabelledby: string | null = null;
  @Input({ alias: 'aria-describedby' }) ariaDescribedby: string | null = null;
  /** The outcome in words: heading of the panel and name of its region. */
  @Input({ required: true }) title = '';
  @Input() headingLevel: 1 | 2 | 3 | 4 | 5 | 6 = 1;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 1); }
  @Input() description = '';
  @Input() tone: ConfirmationTone = 'success';
  /** Used together: the label of the reference and the reference itself. */
  @Input() referenceLabel = ''; @Input() reference = '';
  /** `copyLabel` adds a button that copies the reference and then needs the other two. */
  @Input() copyLabel = ''; @Input() copiedMessage = ''; @Input() failedMessage = '';
  @ViewChild('heading') private heading?: ElementRef<HTMLHeadingElement>;
  protected readonly texts = new HwTexts('hw-confirmation-panel');
  protected readonly icons = confirmationIcons;
  protected readonly hasText = hasText;
  protected readonly titleId = injectId('hw-confirmation-panel') + '-title';
  protected get referenceValue(): string | null {
    return hasText(this.referenceLabel) ? this.texts.need('reference', this.reference, 'referenceLabel is given') : hasText(this.reference) ? this.reference : null;
  }
  protected get copyable(): boolean {
    if (!hasText(this.copyLabel)) return false;
    const copied = this.texts.has('copiedMessage', this.copiedMessage, 'copyLabel is given'), failed = this.texts.has('failedMessage', this.failedMessage, 'copyLabel is given');
    return copied && failed;
  }
  /** Focuses the heading, so that the outcome is read first. */
  focus(options?: FocusOptions): void { this.heading?.nativeElement.focus(options); }
}
