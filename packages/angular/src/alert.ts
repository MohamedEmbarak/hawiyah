import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, EventEmitter, inject, Input, Output, signal, ViewChild } from '@angular/core';
import type { AfterViewChecked } from '@angular/core';
import { toneIcons } from '@hawiyah/core';
import type { FocusTarget, HeadingLevel, IconName } from '@hawiyah/core';
import { focusAfterRemoval, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { hostHasName, injectHostAttribute } from './host-attributes';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HwObservedEmitter, observeHost } from './platform';
import { HwTexts } from './text';

/** The host is the alert. title is an input, not a native tooltip, and is removed from the host. role stays an input, so that a
 * static role="status" and [role] both reach it. Content marked hwAlertTitle takes the place of `title`, and content marked
 * hwAlertActions are one or two buttons or links that belong to the message. The alert never removes itself: the application
 * does it when (dismissed) is emitted. */
@Component({selector: 'hw-alert', exportAs: 'hwAlert', standalone: true, imports: [HwIconComponent, NgTemplateOutlet], host: {class: 'hw-alert', '[attr.title]': 'null', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant', '[attr.data-size]': 'size', '[attr.data-placement]': 'placement'}, template: `<ng-template #titleContent>@if (title) {<ng-container>{{ title }}</ng-container>}<ng-content select="[hwAlertTitle]" /></ng-template>@if (iconName; as name) {<hw-icon class="hw-alert-icon" [name]="name" />}<div class="hw-alert-content"><div class="hw-alert-text">@if (toneLabel) {<span class="hw-sr-only">{{ toneLabel }} </span>}@if (titleLevel) {${headingTemplate('titleLevel', '<ng-container [ngTemplateOutlet]="titleContent" />', ' #heading class="hw-alert-title" [id]="titleId"')}} @else {<p #heading class="hw-alert-title" [id]="titleId"><ng-container [ngTemplateOutlet]="titleContent" /></p>}<ng-content /></div><div class="hw-alert-actions"><ng-content select="[hwAlertActions]" /></div></div>@if (hasDismissListener()) {<button type="button" class="hw-button hw-alert-dismiss" data-variant="ghost" data-size="md" [attr.aria-label]="texts.need('closeLabel', closeLabel, 'a dismissed listener is bound')" (click)="dismissed.emit()"><hw-icon name="cancel-01" size="md" /></button>}`})
export class HwAlertComponent implements AfterViewChecked {
  @Input() tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' = 'info';
  @Input() variant?: 'default' | 'outline' | 'minimal';
  /** `sm` is for a card, a cell of a table or a notice of one line. */
  @Input() size?: 'sm' | 'md';
  /** `page` is a notice at the top of the page, as wide as the page. A title makes it a region with that name; nothing is announced by itself. */
  @Input() placement?: 'inline' | 'page';
  @Input() title = '';
  /** The level of the title, 1 to 6, for a message that belongs to the page. Without it the title is no heading, and in a page notice it has level 2. */
  @Input() headingLevel?: HeadingLevel;
  /** Another packaged icon in the colour of the tone, or `false` for none. */
  @Input() icon?: IconName | false;
  /** A word for the tone, such as "Warning:", that a screen reader hears before the title. Give it when the title does not say it itself. */
  @Input() toneLabel = '';
  /** Without it a danger alert is role="alert" and every other tone role="status". A page notice is a region while it has a title or another name. */
  @Input() role?: 'alert' | 'status' | 'region' | 'group' | 'note';
  /** Accessible name of the dismiss button, which is rendered while a (dismissed) listener is bound. */
  @Input() closeLabel = '';
  /** What takes the focus when the alert has gone after a press on its close button or on an action: an element, or a function that
   * is asked at that moment. Without it the application places the focus. */
  @Input() finalFocus?: FocusTarget | ElementRef<HTMLElement>;
  protected readonly hasDismissListener = signal(false);
  @Output() readonly dismissed: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasDismissListener.set(observed));
  @ViewChild('heading') private heading?: ElementRef<HTMLElement>;
  protected readonly texts = new HwTexts('hw-alert');
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly generatedId = injectId('hw-alert');
  private readonly roleAttribute = injectHostAttribute('role');
  private readonly nameAttribute = injectHostAttribute('aria-labelledby');
  constructor() {
    observeHost(host => {
      const press = (event: MouseEvent) => focusAfterRemoval(host, event, this.finalFocus instanceof ElementRef ? this.finalFocus.nativeElement : this.finalFocus);
      host.addEventListener('click', press, true);
      return {destroy: () => host.removeEventListener('click', press, true)};
    });
  }
  protected get titleId(): string { return `${this.host.id || this.generatedId}-title`; }
  protected get titleLevel(): HeadingLevel | 0 { return this.placement === 'page' || this.headingLevel ? normalizeHeadingLevel(this.headingLevel, 2) : 0; }
  protected get iconName(): IconName | null { return this.icon === false ? null : this.icon || toneIcons[this.tone]; }
  /** What the application projects is known only now: a page notice is a region while it has a name. */
  ngAfterViewChecked(): void {
    const page = this.placement === 'page', titled = !!this.heading?.nativeElement.textContent?.trim();
    this.nameAttribute.offer(page && titled && !this.host.getAttribute('aria-label')?.trim() ? this.titleId : null);
    this.roleAttribute.set(this.role ?? (page ? hostHasName(this.host) ? 'region' : null : this.tone === 'danger' ? 'alert' : 'status'));
  }
}
