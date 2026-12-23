import { Component, ElementRef, EventEmitter, Input, Output, TemplateRef, ViewChild, signal } from '@angular/core';
import type { AfterViewChecked } from '@angular/core';
import { prepareRemovalFocus } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { HwBadgeComponent } from './badge';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { HwNamedRoot } from './root-name';
import { injectId } from './ids';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';
import { itemOutlet } from './item-template';

/** `dateLabel` is the visible date and `dateTime` its machine-readable value; an item is unread until `read` is true. */
export interface HwNotificationItem { id: string; title: string; description?: string; href?: string; dateTime?: string; dateLabel?: string; read?: boolean; }
/** A section named by its visible heading (`label`), or by an aria-label or aria-labelledby written on the host, which the host
 * does not keep. The list is application state: (markedRead) and (dismissed) report the item id and the application updates `items`.
 * After an action focus goes to the same control of the next item, else of the previous one, else to the section. */
@Component({selector: 'hw-notification-list', exportAs: 'hwNotificationList', standalone: true, imports: [HwBadgeComponent, HwIconComponent, NgTemplateOutlet], template: `<section #region class="hw-notification-list" [attr.tabindex]="hasReadListener() || hasDismissListener() ? -1 : null" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && label ? titleId : null)" [attr.aria-describedby]="ariaDescribedby">@if (heading; as text) {${headingTemplate('titleLevel', '{{ text }}', ' [id]="titleId"')}}@if (items.length) {<ul>@for (item of items; track item.id; let index = $index) {<li [attr.data-state]="item.read ? 'read' : 'unread'">${headingTemplate('innerLevel', '<ng-container [ngTemplateOutlet]="itemTitle" [ngTemplateOutletContext]="{$implicit: item}" />')}@if (!item.read && texts.need('unreadLabel', unreadLabel); as text) {<hw-badge [tone]="'info'">{{ text }}</hw-badge>}@if (item.description) {<p>{{ item.description }}</p>}@if (item.dateLabel) {<time [attr.datetime]="item.dateTime || null">{{ item.dateLabel }}</time>}@if (itemTemplate) {${itemOutlet}}@if (!item.read && hasReadListener()) {@if (texts.call('getMarkReadLabel', getMarkReadLabel, [item], 'a markedRead listener is bound'); as text) {<div class="hw-notification-actions"><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-mark-read (click)="act(markedRead, item, $event)">{{ text }}</button></div>}}@if (hasDismissListener()) {<button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-dismiss [attr.aria-label]="texts.call('getDismissLabel', getDismissLabel, [item], 'a dismissed listener is bound')" (click)="act(dismissed, item, $event)"><hw-icon name="cancel-01" size="md" /></button>}</li>}</ul>} @else {@if (texts.need('emptyMessage', emptyMessage); as text) {<p>{{ text }}</p>}}</section><ng-template #itemTitle let-item>@if (item.href) {<a class="hw-link" [href]="item.href">{{ item.title }}</a>} @else {<ng-container>{{ item.title }}</ng-container>}</ng-template>`})
export class HwNotificationListComponent extends HwNamedRoot implements AfterViewChecked {
  /** Text of the paragraph shown in place of the list when it is empty; text of the badge on unread items. `label` is the visible heading. */
  @Input() items: readonly HwNotificationItem[] = []; @Input({required: true}) emptyMessage = ''; @Input() unreadLabel = '';
  /** Accessible name of an item's dismiss button, which is rendered while a (dismissed) listener is bound. */
  @Input() getDismissLabel?: string | ((item: HwNotificationItem) => string);
  /** Text of the button that marks an unread item read, which is rendered while a (markedRead) listener is bound. */
  @Input() getMarkReadLabel?: string | ((item: HwNotificationItem) => string);
  /** Displays further content of each item, after its description and date and before its buttons. */
  @Input() itemTemplate?: TemplateRef<{$implicit: HwNotificationItem; index: number}>;
  /** Level of the list heading, 1 to 6; the item titles are one level below it. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected get innerLevel() { return normalizeHeadingLevel(this.headingLevel, 2, 1); }
  protected readonly texts = new HwTexts('hw-notification-list');
  protected readonly titleId = injectId('hw-notification-list') + '-title';
  protected readonly hasDismissListener = signal(false);
  protected readonly hasReadListener = signal(false);
  @Output() readonly dismissed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasDismissListener.set(observed));
  @Output() readonly markedRead: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasReadListener.set(observed));
  @ViewChild('region') private region?: ElementRef<HTMLElement>;
  private pending?: () => void;
  protected get heading(): string | null { return this.ariaLabel || this.ariaLabelledby ? this.label || null : this.texts.need('label', this.label); }
  protected act(output: EventEmitter<string>, item: HwNotificationItem, event: Event): void {
    const region = this.region?.nativeElement;
    this.pending = region ? prepareRemovalFocus(region, event.currentTarget as HTMLElement, {item: ':scope > ul > li', control: output === this.markedRead ? '[data-hw-mark-read]' : '[data-hw-dismiss]', fallback: region}) : undefined;
    output.emit(item.id);
  }
  /** After every check: the application may take the item away only after a confirmation or its server's answer. */
  ngAfterViewChecked(): void { this.pending?.(); }
}
