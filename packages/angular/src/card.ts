import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectorRef, Component, contentChild, Directive, ElementRef, EventEmitter, inject, Injectable, Input, Output, signal, ViewChild } from '@angular/core';
import type { AfterViewChecked, AfterViewInit, DoCheck, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { checkCard, createCardDetails, getCardControl, hasText, isDirectionalIcon, normalizeHeadingLevel, warnInDevelopment } from '@hawiyah/core/internal';
import type { CardDetails } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { forwardedAriaHost, injectHostAttribute } from './host-attributes';
import { injectIconCheck, injectIconRole } from './icon';
import { injectId } from './ids';
import { HwDisabledLink, HwLinkDirective } from './link';
import { injectIsBrowser } from './platform';
import { HwTexts } from './text';

declare const ngDevMode: unknown;

/** What a card and its parts share. Every card provides its own; `base` starts the ids. */
@Injectable()
export class HwCardState {
  /** Whether the component writes the header, the body and the foot around the marked content itself. */
  packaged = false;
  disabled = false;
  /** Id of the text that says why the card is disabled. */
  reason: string | null = null;
  /** The id that the application gave the title. */
  named: string | null = null;
  /** How many links of the application are in the card: one, or none. */
  readonly links = signal(0);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly generated = injectId('hw-card');
  get base(): string { return this.host.getAttribute('id') || this.generated; }
  get titleId(): string { return this.named ?? `${this.base}-title`; }
  /** Moves the focus to the link of the card or, in one that opens, to its button; without either to the card itself. */
  focus(options?: FocusOptions): void { const root = this.host.matches('.hw-card') ? this.host : this.host.querySelector<HTMLElement>('.hw-card'); if (root) getCardControl(root)?.focus(options); }
}
/** While a card is disabled, a click in it does nothing. */
export const stopWhile = (disabled: boolean, event: Event): void => { if (disabled) { event.preventDefault(); event.stopPropagation(); } };
/** Whether a part draws itself: hw-card writes the element around what is marked for it, so no class stands twice. */
const injectDrawn = () => !inject(HwCardState, {optional: true})?.packaged;

/** The bare card: it holds the parts that the application puts in it. Its title has the id `{id}-title`. */
@Directive({
  selector: '[hwCardRoot]', exportAs: 'hwCardRoot', standalone: true, providers: [HwCardState],
  host: {class: 'hw-card', '[class.hw-card-action]': 'card.links() > 0', '[attr.data-variant]': 'variant', '[attr.data-media-placement]': 'mediaPlacement', '[attr.data-disabled]': 'disabled || null', '(click)': 'guard($event)'},
})
export class HwCardRootDirective implements DoCheck {
  @Input() variant?: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost';
  /** Where the picture stands, `top` without it. With `start` the rest of the card stands in `div.hw-card-content`. */
  @Input() mediaPlacement?: 'top' | 'bottom' | 'start';
  /** Gives the card the look of one that cannot be used, and its hwCardLink that state. */
  @Input({transform: booleanAttribute}) disabled = false;
  protected readonly card = inject(HwCardState, {self: true});
  /** Moves the focus to the hwCardLink of the card; without one to the card itself. */
  focus(options?: FocusOptions): void { this.card.focus(options); }
  ngDoCheck(): void { this.card.disabled = this.disabled; }
  protected guard(event: Event): void { stopWhile(this.disabled, event); }
}
/** The picture of a card. It is content: its image has an alternative text, empty when it only decorates. Inside hw-card the
 * mark goes on the picture itself. */
@Directive({selector: '[hwCardMedia]', exportAs: 'hwCardMedia', standalone: true, host: {'[class.hw-card-media]': 'drawn', '[style.--hw-card-media-ratio]': 'drawn && ratio || null'}})
export class HwCardMediaDirective {
  private readonly given = signal<string | undefined>(undefined);
  /** A CSS ratio, such as `16/9`. The picture or the video fills the place. */
  @Input() set ratio(value: string | undefined) { this.given.set(value); }
  get ratio(): string | undefined { return this.given(); }
  protected readonly drawn = injectDrawn();
}
/** At most two icon buttons, or one menu, at the end of the title. */
@Directive({selector: '[hwCardActions]', exportAs: 'hwCardActions', standalone: true, host: {'[class.hw-card-actions]': 'drawn'}})
export class HwCardActionsDirective { protected readonly drawn = injectDrawn(); }
/** The part of hw-card that opens, with its button before it. */
@Directive({selector: '[hwCardDetails]', exportAs: 'hwCardDetails', standalone: true})
export class HwCardDetailsDirective {}
@Directive({selector: '[hwCardHeader]', exportAs: 'hwCardHeader', standalone: true, host: {'[class.hw-card-header]': 'drawn', '[attr.data-orientation]': "drawn ? 'vertical' : null", '[attr.data-actions]': "drawn && actions() ? 'true' : null"}})
export class HwCardHeaderDirective {
  protected readonly actions = contentChild(HwCardActionsDirective, {descendants: false});
  protected readonly drawn = injectDrawn();
}
/** The title of a card, on the heading of the application. Its id is the one that hwCardLink reads; an `id` written here
 * wins. */
@Directive({selector: '[hwCardTitle]', exportAs: 'hwCardTitle', standalone: true, host: {class: 'hw-card-title'}})
export class HwCardTitleDirective implements DoCheck, OnDestroy {
  private readonly card = inject(HwCardState, {optional: true});
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly id = injectHostAttribute('id');
  ngDoCheck(): void { if (!this.card) return; this.id.offer(`${this.card.base}-title`); this.card.named = this.host.getAttribute('id'); }
  ngOnDestroy(): void { if (this.card) this.card.named = null; }
}
@Directive({selector: '[hwCardDescription]', exportAs: 'hwCardDescription', standalone: true, host: {class: 'hw-card-description'}})
export class HwCardDescriptionDirective {}
@Directive({selector: '[hwCardBody]', exportAs: 'hwCardBody', standalone: true, host: {'[class.hw-card-body]': 'drawn'}})
export class HwCardBodyDirective { protected readonly drawn = injectDrawn(); }
@Directive({selector: '[hwCardFooter]', exportAs: 'hwCardFooter', standalone: true, host: {'[class.hw-card-footer]': 'drawn'}})
export class HwCardFooterDirective { protected readonly drawn = injectDrawn(); }
/** The featured icon of a card, above its title. It is decoration: the title says what the card is. The host is the tile. */
@Component({
  selector: 'hw-card-icon', exportAs: 'hwCardIcon', standalone: true, template: `<span class="hw-icon" [attr.data-icon]="icon" [attr.data-directional]="turns ? 'true' : null"></span>`,
  host: {class: 'hw-icon-background hw-card-icon', 'data-variant': 'featured', '[attr.data-size]': 'size', '[attr.data-tone]': 'tone', '[attr.data-style]': 'iconStyle'},
})
export class HwCardIconComponent implements OnChanges, DoCheck {
  @Input({required: true}) icon: IconName = '';
  /** 40, 48 or 56px. */
  @Input() size: 'md' | 'lg' | 'xl' = 'lg';
  @Input() tone: 'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'danger' = 'primary';
  @Input() iconStyle: 'light' | 'outline' | 'dark' = 'light';
  private readonly writeRole = injectIconRole();
  private readonly check = injectIconCheck('hw-card-icon', host => host.firstElementChild);
  protected get turns(): boolean { return isDirectionalIcon(this.icon); }
  ngOnChanges(changes: SimpleChanges): void { if (changes['icon']) this.check(); }
  ngDoCheck(): void { this.writeRole(); }
}
/** The one link of a card, on the link of the application, so `routerLink` works. Its area is the whole card. In hwCardTitle
 * it is the title; elsewhere it is a button that is read with the title, or keeps the look of an hwLink. */
@Directive({selector: 'a[hwCardLink]', exportAs: 'hwCardLink', standalone: true, host: {class: 'hw-card-link', '[class.hw-button]': 'button'}})
export class HwCardLinkDirective extends HwDisabledLink implements DoCheck, OnDestroy {
  private readonly card = inject(HwCardState, {optional: true});
  private readonly title = inject(HwCardTitleDirective, {optional: true});
  protected readonly button = !this.title && !inject(HwLinkDirective, {optional: true, self: true});
  private readonly id = injectHostAttribute('id');
  private readonly names = injectHostAttribute('aria-labelledby');
  private readonly reason = injectHostAttribute('aria-describedby');
  private readonly look = injectHostAttribute('data-variant');
  constructor() { super(); this.card?.links.update(count => count + 1); }
  protected override get unavailable(): boolean { return this.disabled || (this.card?.disabled ?? false); }
  // With a reason that can be read the disabled link takes the focus.
  protected override get reachable(): boolean { return Boolean(this.card?.reason); }
  override ngDoCheck(): void {
    super.ngDoCheck();
    if (this.button) this.look.offer('secondary');
    if (!this.card) return;
    this.reason.offer(this.unavailable ? this.card.reason : null);
    if (this.title) return;
    this.id.offer(`${this.card.base}-action`);
    this.names.offer(this.host.getAttribute('aria-label')?.trim() ? null : `${this.host.getAttribute('id')} ${this.card.titleId}`);
  }
  override ngOnDestroy(): void { super.ngOnDestroy(); this.card?.links.update(count => count - 1); }
}

/** The attributes of the link that hw-card writes. */
const linkAttributes = `[attr.href]="disabled ? null : href" [attr.target]="target" [attr.rel]="rel" [attr.role]="disabled ? 'link' : null" [attr.aria-disabled]="disabled || null" [attr.tabindex]="disabled ? (reason ? 0 : -1) : null" [attr.aria-describedby]="reason"`;
/** A region that the application marks, in the element that the card gives it, once its directive says that it is there. */
function region(name: string, tag: string): string {
  return `@if (${name}()) {<div ${tag}><ng-container [ngTemplateOutlet]="${name}Content" /></div>} @else {<ng-container [ngTemplateOutlet]="${name}Content" />}`;
}

/** A card with an anatomy: a picture, an icon, a title, a description, `[hwCardHeader]`, actions, the content, the part that
 * opens and a foot. `[hwCardHeader]` and `[hwCardFooter]` are marks alone; `[hwCardMedia]`, `[hwCardActions]` and
 * `[hwCardDetails]` need their directives, because a card draws their place only when they are there. */
@Component({
  selector: 'hw-card', exportAs: 'hwCard', standalone: true, imports: [NgTemplateOutlet, HwCardIconComponent], providers: [HwCardState],
  host: {...forwardedAriaHost, '[attr.title]': 'null'},
  template: `
  <ng-template #mediaContent><ng-content select="[hwCardMedia]" /></ng-template>
  <ng-template #actionsContent><ng-content select="[hwCardActions]" /></ng-template>
  <ng-template #detailsContent><ng-content select="[hwCardDetails]" /></ng-template>
  <ng-template #picture>${region('media', 'class="hw-card-media" [style.--hw-card-media-ratio]="media()?.ratio || null"')}</ng-template>
  <ng-template #heading>@if (linked && !action) {<a class="hw-card-link" ${linkAttributes}>{{ title }}</a>} @else {<ng-container>{{ title }}</ng-container>}</ng-template>
  <ng-template #content><header #header class="hw-card-header" [attr.id]="speaking ? base + '-header' : null" [attr.data-orientation]="stacked ? 'vertical' : null" [attr.data-actions]="actions() ? 'true' : null">@if (icon) {<hw-card-icon [icon]="icon" />}@if (titled) {${headingTemplate('titleLevel', '<ng-container [ngTemplateOutlet]="heading" />', ' class="hw-card-title" [attr.id]="titleId"')}}@if (hasText(description)) {<div class="hw-card-description">{{ description }}</div>}@if (reason) {<p class="hw-card-reason" [attr.id]="reason">{{ disabledReason }}</p>}<ng-content select="[hwCardHeader]" />${region('actions', 'class="hw-card-actions"')}</header><div class="hw-card-body" [attr.id]="speaking ? base + '-body' : null"><ng-content /></div>@if (label; as text) {<div class="hw-card-expand"><button #button type="button" class="hw-button" [attr.id]="base + '-expand'" data-variant="link" data-size="sm" [attr.aria-expanded]="expanded" [attr.aria-controls]="base + '-details'" [attr.aria-labelledby]="titled ? base + '-expand ' + titleId : null" [attr.aria-describedby]="reason" [attr.aria-disabled]="disabled || null" (click)="toggle()">{{ text }}</button></div>}@if (!linked) {${region('details', `#region class="hw-card-details" [attr.id]="base + '-details'" [attr.hidden]="label && closed ? 'until-found' : null"`)}}<footer class="hw-card-footer">@if (action) {<a class="hw-button hw-card-link" data-variant="secondary" [attr.id]="base + '-action'" [attr.aria-labelledby]="titled ? base + '-action ' + titleId : null" ${linkAttributes}>{{ actionLabel }}</a>}<ng-content select="[hwCardFooter]" /></footer></ng-template>
  <article class="hw-card" [class.hw-card-action]="linked || card.links() > 0" [attr.data-variant]="variant" [attr.data-media-placement]="mediaPlacement" [attr.data-disabled]="disabled || null" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" (click)="guard($event)">@if (mediaPlacement !== 'bottom') {<ng-container [ngTemplateOutlet]="picture" />}@if (media() && mediaPlacement === 'start') {<div class="hw-card-content"><ng-container [ngTemplateOutlet]="content" /></div>} @else {<ng-container [ngTemplateOutlet]="content" />}@if (speaking) {<a #speaker class="hw-card-link" ${linkAttributes} [attr.aria-label]="ariaLabel"></a>}@if (mediaPlacement === 'bottom') {<ng-container [ngTemplateOutlet]="picture" />}</article>`,
})
export class HwCardComponent implements DoCheck, AfterViewInit, AfterViewChecked, OnDestroy {
  @Input() variant?: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost';
  /** Where the picture stands, `top` without it. */
  @Input() mediaPlacement?: 'top' | 'bottom' | 'start';
  /** The name of a packaged icon, above the title. For another size, tone or style write an hw-card-icon in `[hwCardHeader]`. */
  @Input() icon?: IconName;
  @Input() title = '';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  @Input() description = '';
  /** Written on the host, these reach the article; the host keeps none of them. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  /** Makes the card one link: a button in the foot with `actionLabel`, else the title. The whole card is its target; the
   * other controls in it stay usable. */
  @Input() href: string | undefined;
  @Input() target: string | undefined;
  @Input() rel: string | undefined;
  /** Text of the button that leads to `href`. It is read with the title. */
  @Input() actionLabel = '';
  @Input({transform: booleanAttribute}) disabled = false;
  /** Why the card is disabled. It stands below the description. */
  @Input() disabledReason = '';
  /** Text of the button that opens `[hwCardDetails]`, while they are closed; required with them. A card with `href` does
   * not open. */
  @Input() expandLabel = '';
  /** Text of the button while the details are open; required with `[hwCardDetails]`. */
  @Input() collapseLabel = '';
  @Input({transform: booleanAttribute}) expanded = false;
  @Output() readonly expandedChange = new EventEmitter<boolean>();
  // Signal queries: marked content that appears or leaves in the application's own template renders the card again.
  protected readonly media = contentChild(HwCardMediaDirective, {descendants: false});
  protected readonly actions = contentChild(HwCardActionsDirective, {descendants: false});
  protected readonly details = contentChild(HwCardDetailsDirective, {descendants: false});
  @ViewChild('header') private readonly header?: ElementRef<HTMLElement>;
  @ViewChild('speaker') private readonly speaker?: ElementRef<HTMLElement>;
  @ViewChild('button') private readonly button?: ElementRef<HTMLElement>;
  @ViewChild('region') private readonly region?: ElementRef<HTMLElement>;
  protected readonly hasText = hasText;
  protected readonly card = inject(HwCardState, {self: true});
  protected get base(): string { return this.card.base; }
  protected get titleId(): string { return this.card.titleId; }
  protected get reason(): string | null { return this.disabled && hasText(this.disabledReason) ? `${this.base}-reason` : null; }
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly texts = new HwTexts('hw-card');
  private readonly changes = inject(ChangeDetectorRef);
  private readonly browser = injectIsBrowser();
  protected get linked(): boolean { return this.href !== undefined; }
  protected get titled(): boolean { return hasText(this.title); }
  protected get stacked(): boolean { return this.titled || Boolean(this.icon) || hasText(this.description) || Boolean(this.actions()) || Boolean(this.reason); }
  protected get action(): boolean { return this.linked && hasText(this.actionLabel); }
  /** A link without a text of its own is named by what the card says. */
  protected get speaking(): boolean { return this.linked && !this.titled && !this.action; }
  /** Text of the button that opens the card. Both texts are asked for at once: without them there is no button, and the part is open. */
  protected get label(): string | null {
    if (!this.details() || this.linked) return null;
    const more = this.texts.need('expandLabel', this.expandLabel, '[hwCardDetails] is given'), less = this.texts.need('collapseLabel', this.collapseLabel, '[hwCardDetails] is given');
    return more && less ? this.expanded ? less : more : null;
  }
  private initial?: boolean;
  /** The state of the first render. After it the region belongs to core, which keeps it on the page while it closes. */
  protected get closed(): boolean { return this.initial ??= !this.expanded; }
  constructor() { this.card.packaged = true; }
  /** Moves the focus to the link of a card with `href`, or to the button of one that opens; without either to the card itself. */
  focus(options?: FocusOptions): void { this.card.focus(options); }
  protected guard(event: Event): void { stopWhile(this.disabled, event); }
  protected toggle(): void { if (!this.disabled) this.show(!this.expanded); }
  private show(expanded: boolean): void { this.expanded = expanded; this.expandedChange.emit(expanded); }
  private motion?: { region: HTMLElement; details: CardDetails };
  ngDoCheck(): void { this.card.disabled = this.disabled; this.card.reason = this.reason; }
  ngAfterViewInit(): void {
    if (typeof ngDevMode !== 'undefined' && ngDevMode === false) return;
    checkCard('hw-card', {href: this.linked, named: this.titled || this.action || hasText(this.ariaLabel) || hasText(this.ariaLabelledby), details: Boolean(this.details())});
    const missing = ([['hwCardMedia', this.media()], ['hwCardActions', this.actions()], ['hwCardDetails', this.details()]] as const).find(([mark, found]) => !found && [...this.host.querySelectorAll(`[${mark}]`)].some(element => element.closest('hw-card, .hw-card') === this.host.querySelector('.hw-card')));
    if (missing) warnInDevelopment(`hw-card\u0000${missing[0]}`, `Hawiyah: hw-card has content marked [${missing[0]}], but the component that writes it does not import H${missing[0].slice(1)}Directive, so the content has no place in the card.`);
  }
  ngAfterViewChecked(): void {
    const speaker = this.speaker?.nativeElement, header = this.header?.nativeElement;
    if (speaker && header) {
      const names = this.ariaLabelledby ?? (this.ariaLabel ? null : `${this.base}-${header.childElementCount || header.textContent?.trim() ? 'header' : 'body'}`);
      if (names === null) speaker.removeAttribute('aria-labelledby'); else if (speaker.getAttribute('aria-labelledby') !== names) speaker.setAttribute('aria-labelledby', names);
    }
    if (!this.browser) return;
    const button = this.button?.nativeElement, region = button && this.region?.nativeElement;
    if (this.motion && this.motion.region !== region) { this.motion.details.destroy(); this.motion = undefined; }
    if (region && !this.motion) this.motion = {region, details: createCardDetails(button, region, () => { this.show(true); this.changes.markForCheck(); })};
    this.motion?.details.set(this.expanded, this.disabled);
  }
  ngOnDestroy(): void { this.motion?.details.destroy(); }
}
