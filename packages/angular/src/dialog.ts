import { booleanAttribute, Component, Directive, ElementRef, forwardRef, inject, Input, ViewChild } from '@angular/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import { dialogTemplate } from './dialog-template';
import { HwFeaturedIconComponent } from './featured-icon';
import { forwardedAriaHost } from './host-attributes';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { dialogGlyph, HwDialogBaseDirective, HwModalDirective } from './modal';
import { HW_TEXT_OWNER, HwTexts } from './text';

// The input named title is not a native tooltip on the wrapper element. aria-label, aria-labelledby and
// aria-describedby written on the host are inputs: they reach the native dialog and leave the wrapper.
/** The packaged dialog: the parts in their usual places. hw-dialog and hw-drawer are made of it.
 * Internal: not exported from public-api.ts. */
@Directive({ host: {...forwardedAriaHost, '[attr.title]': 'null'} })
export abstract class HwDialogPanelDirective extends HwDialogBaseDirective {
  @Input({required: true}) title = '';
  /** Replaces the title as the name of the dialog, or names it without reference to the title. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  /** Id of the element that describes the dialog, in place of `description`. */
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input() titleId = injectId('hw-dialog-title');
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  /** Icon before the title, in the colour of `tone`. A tone brings its own icon; `false` leaves it out. */
  @Input() icon?: IconName | false;
  protected get glyph() { return dialogGlyph(this.icon, this.tone); }
  /** A paragraph at the start of the body that describes the dialog. */
  @Input() description = '';
  protected get descriptionId(): string { return `${this.titleId}-description`; }
  protected get describedByParts(): string | null { return this.parts()['aria-describedby'].join(' ') || null; }
  /** Whether the header has a close button. Without it the content needs an action that closes the dialog. */
  @Input({transform: booleanAttribute}) showCloseButton = true;
  /** Accessible name of the header close button, required while the button is there. */
  @Input() closeLabel = '';
  /** @internal Read by hw-date-picker. */ @ViewChild('dialog', {static: true}) dialog!: ElementRef<HTMLDialogElement>;
  protected get native(): HTMLDialogElement { return this.dialog.nativeElement; }
  protected abstract readonly texts: HwTexts;
}

@Component({ selector: 'hw-dialog', exportAs: 'hwDialog', standalone: true, imports: [HwFeaturedIconComponent, HwIconComponent], providers: [{provide: HwModalDirective, useExisting: forwardRef(() => HwDialogComponent)}], template: dialogTemplate('hwDialogFooter') })
export class HwDialogComponent extends HwDialogPanelDirective {
  /** `notification` is the look of a short message. */
  @Input() variant?: 'default' | 'notification';
  /** `top` keeps the upper edge where it is, however much the dialog holds; `center` without it. */
  @Input() placement?: 'center' | 'top';
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window; `center` without it. */
  @Input() override narrowLayout?: 'center' | 'sheet' | 'full';
  protected readonly component = inject(HW_TEXT_OWNER, { optional: true }) ?? 'hw-dialog';
  protected readonly texts = new HwTexts(this.component);
}
