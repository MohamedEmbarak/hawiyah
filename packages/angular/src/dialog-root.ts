import { Component, Directive, ElementRef, forwardRef, inject, Input } from '@angular/core';
import type { AfterContentChecked, DoCheck, OnDestroy } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { HwButtonDirective } from './button';
import { HwOverlayContentDirective, type HwOverlayContentContext } from './content-mount';
import { dialogHeaderStart } from './dialog-template';
import { HwFeaturedIconComponent } from './featured-icon';
import { injectHostAttribute } from './host-attributes';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { dialogGlyph, HwDialogBaseDirective, HwModalDirective, injectModal, type DialogReference } from './modal';
import { HwTexts } from './text';

/** The native dialog of the application. Its attribute `open` belongs to `showModal()`, so one that is written there is only the
 * input. */
@Directive({host: {class: 'hw-dialog', '[attr.open]': 'null', '[attr.data-size]': 'size', '[attr.data-tone]': 'tone', '[attr.data-narrow-layout]': 'narrowLayout'}})
abstract class HwAuthoredDialogDirective extends HwDialogBaseDirective implements DoCheck {
  protected readonly native = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  /** @internal */ override readonly composed = true;
  private readonly closedby = injectHostAttribute('closedby');
  private readonly references = {'aria-labelledby': injectHostAttribute('aria-labelledby'), 'aria-describedby': injectHostAttribute('aria-describedby')};
  ngDoCheck(): void { this.closedby.set(this.closeOnEscape ? null : 'none'); this.look.set({tone: this.tone, handle: this.handle}); }
  override ngAfterViewChecked(): void { this.writeReferences(); super.ngAfterViewChecked(); }
  protected override writeReferences(): void { const parts = this.parts(); for (const attribute of ['aria-labelledby', 'aria-describedby'] as const) this.references[attribute].offer(parts[attribute].join(' ') || null); }
}

/** A dialog that the application puts together: this is the native dialog with its behaviour, and the parts go inside. */
@Directive({selector: 'dialog[hwDialogRoot]', exportAs: 'hwDialogRoot', standalone: true, providers: [{provide: HwModalDirective, useExisting: forwardRef(() => HwDialogRootDirective)}], host: {'[attr.data-variant]': 'variant', '[attr.data-placement]': 'placement'}})
export class HwDialogRootDirective extends HwAuthoredDialogDirective {
  /** `notification` is the look of a short message. */
  @Input() variant?: 'default' | 'notification';
  /** `top` keeps the upper edge where it is, however much the dialog holds; `center` without it. */
  @Input() placement?: 'center' | 'top';
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window; `center` without it. */
  @Input() override narrowLayout?: 'center' | 'sheet' | 'full';
  protected readonly component = 'hwDialogRoot';
}

/** `hwDialogRoot` at an edge of the window. */
@Directive({selector: 'dialog[hwDrawerRoot]', exportAs: 'hwDrawerRoot', standalone: true, providers: [{provide: HwModalDirective, useExisting: forwardRef(() => HwDrawerRootDirective)}], host: {class: 'hw-drawer', '[attr.data-side]': 'side', '[attr.data-surface]': 'surface'}})
export class HwDrawerRootDirective extends HwAuthoredDialogDirective {
  /** Edge of the window at which the drawer stands. */
  @Input() override side: 'start' | 'end' | 'bottom' = 'end';
  /** On a window narrower than 40rem: a sheet at the lower edge, or the whole window; `side` without it. */
  @Input() override narrowLayout?: 'side' | 'sheet' | 'full';
  /** Ground of the drawer: white, which suits a dark or busy page, or grey for a light one; `default` without it. */
  @Input() surface?: 'default' | 'muted';
  protected readonly component = 'hwDrawerRoot';
}

/** What a dialog or a drawer renders when its input `mount` says so. In the packaged ones it stands in the body, in
 * `hwDialogRoot` and `hwDrawerRoot` where it is written. `let-close="close"` closes the dialog. */
@Directive({selector: 'ng-template[hwDialogContent], ng-template[hwDrawerContent]', exportAs: 'hwDialogContent, hwDrawerContent', standalone: true})
export class HwDialogContentDirective extends HwOverlayContentDirective {
  protected readonly content = injectModal('hwDialogContent').lazy;
  static ngTemplateContextGuard(_directive: HwDialogContentDirective, context: unknown): context is HwOverlayContentContext { return true; }
}

/** Holds the title and, beside it, a button with `hwDialogClose`. It stays in view while the body scrolls. */
@Component({selector: 'header[hwDialogHeader]', exportAs: 'hwDialogHeader', standalone: true, imports: [HwFeaturedIconComponent], host: {class: 'hw-dialog-header', '[attr.data-icon]': "icon === false ? 'none' : null"}, template: `${dialogHeaderStart}<ng-content />`})
export class HwDialogHeaderComponent {
  /** Icon before the title, in the colour of the `tone` of the dialog. A tone brings its own icon; `false` leaves it out. */
  @Input() icon?: IconName | false;
  private readonly modal = injectModal('hwDialogHeader');
  protected get tone() { return this.modal.look().tone; }
  protected get handle(): boolean { return this.modal.look().handle; }
  protected get glyph() { return dialogGlyph(this.icon, this.tone); }
}

/** The dialog refers to the part by its id for as long as the part is there. */
@Directive()
abstract class HwDialogReferenceDirective implements DoCheck, OnDestroy {
  protected abstract readonly attribute: DialogReference;
  protected abstract readonly modal: HwModalDirective;
  abstract id: string;
  private referred?: string; private forget?: () => void;
  ngDoCheck(): void { if (this.id === this.referred) return; this.forget?.(); this.referred = this.id; this.forget = this.modal.refer(this.attribute, this.id); }
  ngOnDestroy(): void { this.forget?.(); }
}
/** Names the dialog around it for as long as it is there. */
@Directive({selector: '[hwDialogTitle]', exportAs: 'hwDialogTitle', standalone: true, host: {'[id]': 'id'}})
export class HwDialogTitleDirective extends HwDialogReferenceDirective {
  @Input() id = injectId('hw-dialog-title');
  protected readonly attribute = 'aria-labelledby'; protected readonly modal = injectModal('hwDialogTitle');
}
/** Describes the dialog around it for as long as it is there: a screen reader says it after the title. */
@Directive({selector: '[hwDialogDescription]', exportAs: 'hwDialogDescription', standalone: true, host: {'[id]': 'id'}})
export class HwDialogDescriptionDirective extends HwDialogReferenceDirective {
  @Input() id = injectId('hw-dialog-description');
  protected readonly attribute = 'aria-describedby'; protected readonly modal = injectModal('hwDialogDescription');
}

/** The part of a dialog that scrolls. */
@Directive({selector: '[hwDialogBody]', exportAs: 'hwDialogBody', standalone: true, host: {class: 'hw-dialog-body'}})
export class HwDialogBodyDirective {}

/** Holds the actions, and stays in view while the body scrolls. In hw-dialog, which has a footer of its own, the attribute only
 * marks what goes there. */
@Directive({selector: '[hwDialogFooter]', exportAs: 'hwDialogFooter', standalone: true, host: {'[class.hw-dialog-footer]': 'own'}})
export class HwDialogFooterDirective { protected readonly own = inject(HwModalDirective, {optional: true})?.composed !== false; }

/** A button that closes the dialog around it, unless a listener of `closeRequest` refuses. Without content it is the button of
 * the header. */
@Component({selector: 'button[hwDialogClose]', exportAs: 'hwDialogClose', standalone: true, imports: [HwIconComponent], hostDirectives: [{directive: HwButtonDirective, inputs: ['size', 'disabled', 'loading']}], host: {'[attr.label]': 'null', '(click)': 'press($event)'}, template: '<ng-content><hw-icon name="cancel-01" size="md" /></ng-content>'})
export class HwDialogCloseComponent implements AfterContentChecked {
  /** Name of the button when it has no text of its own. */
  @Input() label = '';
  /** `secondary` with a text, `ghost` as an icon alone, unless this says otherwise. */
  @Input() variant?: HwButtonDirective['variant'];
  private readonly modal = injectModal('hwDialogClose'); private readonly button = inject(HwButtonDirective);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly name = injectHostAttribute('aria-label'); private readonly texts = new HwTexts('hwDialogClose');
  constructor() { this.texts.watch(() => this.writeName()); }
  /** The content is rendered by now, and the attributes of the button are written after this. */
  ngAfterContentChecked(): void { this.button.variant = this.variant ?? (this.element.textContent?.trim() ? 'secondary' : 'ghost'); this.writeName(); }
  private writeName(): void {
    const { element, texts } = this;
    const named = !!element.textContent?.trim() || element.hasAttribute('aria-labelledby') || !!element.querySelector('[aria-label], img[alt]:not([alt=""])');
    const label = named ? null : texts.shared('closeLabel', this.label);
    this.name.offer(label);
    if (!named && label === null && !element.hasAttribute('aria-label')) texts.need('label', '', 'it has no text');
  }
  protected press(event: Event): void { if (!event.defaultPrevented) this.modal.requestClose(event); }
  /** Moves the focus to the button. */
  focus(options?: FocusOptions): void { this.element.focus(options); }
}
