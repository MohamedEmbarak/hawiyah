import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { getNavigationGroupEntries, type CloseRequest, type HeadingLevel, type NavigationItem } from '@hawiyah/core';
import { getNavigationItemKind, isLinkNavigationHandled, isNavigationGroupOpen } from '@hawiyah/core/internal';
import { HwDrawerComponent } from './drawer';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { navigationListTemplate } from './navigation-list';
import { HW_TEXT_OWNER, HwTexts } from './text';

/** The item model of NavigationDrawer and SideNavigation: one array feeds both. A group is open when
 * `expanded` is true or when a link inside it is the current page. */
export interface HwNavigationDrawerItem extends NavigationItem { children?: readonly HwNavigationDrawerItem[]; }
// The input named title is not a native tooltip on the wrapper element.
@Component({ selector: 'hw-navigation-drawer', exportAs: 'hwNavigationDrawer', standalone: true, imports: [HwDrawerComponent, HwIconComponent, NgTemplateOutlet], viewProviders: [{ provide: HW_TEXT_OWNER, useValue: 'hw-navigation-drawer' }], host: { class: 'hw-navigation-drawer-host', '[attr.title]': 'null' }, template: `
  <hw-drawer #drawer [title]="title" [titleId]="titleId" [description]="description" [headingLevel]="headingLevel" [open]="open" [side]="side" [surface]="surface" [showCloseButton]="showCloseButton" [closeLabel]="closeLabel" [closeOnBackdrop]="closeOnBackdrop" [closeOnEscape]="closeOnEscape" [initialFocus]="initialFocus" [finalFocus]="finalFocus" (openChange)="changed($event)" (closeRequest)="closeRequest.emit($event)" (openChangeCompleted)="openChangeCompleted.emit($event)">
    <div class="hw-navigation-drawer-user"><ng-content select="[hwNavigationDrawerUser]" /></div>
    <nav class="hw-navigation-drawer-nav" [attr.aria-label]="texts.need('navigationLabel', navigationLabel)" (click)="routeActivation($event)"><ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: items }" /></nav>
    <div hwDrawerFooter><ng-content select="[hwNavigationDrawerFooter]" /></div>
  </hw-drawer>
  ${navigationListTemplate}` })
export class HwNavigationDrawerComponent {
  @Input({ required: true }) title = '';
  @Input() items: readonly HwNavigationDrawerItem[] = [];
  /** Id of the drawer title, which names the dialog. Generated when omitted. */
  @Input() titleId = injectId('hw-navigation-drawer-title');
  /** A paragraph at the start of the body that describes the dialog. */
  @Input() description = '';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  /** Name of the navigation landmark. */
  @Input({ required: true }) navigationLabel = '';
  /** Whether the header has a close button. Without it the content needs an action that closes the drawer. */
  @Input({ transform: booleanAttribute }) showCloseButton = true;
  /** Accessible name of the close button, required while the button is there. */
  @Input() closeLabel = '';
  protected readonly texts = new HwTexts('hw-navigation-drawer');
  @Input() side: 'start' | 'end' = 'start';
  /** Ground of the drawer: white, which suits a dark or busy page, or grey for a light one; `default` without it. */
  @Input() surface?: 'default' | 'muted';
  @Input({ transform: booleanAttribute }) open = false;
  /** Whether a press beside the drawer closes it. */
  @Input({ transform: booleanAttribute }) closeOnBackdrop = true;
  /** Whether Escape and the Back gesture close it. */
  @Input({ transform: booleanAttribute }) closeOnEscape = true;
  /** What takes the focus on every opening, as on hw-drawer. */
  @Input() initialFocus: HwDrawerComponent['initialFocus'];
  /** What takes the focus after closing, in place of the element that opened the drawer. */
  @Input() finalFocus: HwDrawerComponent['finalFocus'];
  @Output() readonly openChange = new EventEmitter<boolean>();
  /** Before Escape, a press beside the drawer, a close button or a swipe closes it. `$event.preventDefault()` keeps it open. */
  @Output() readonly closeRequest = new EventEmitter<CloseRequest>();
  /** The movement of opening or closing has ended; carries the state that was reached. */
  @Output() readonly openChangeCompleted = new EventEmitter<boolean>();
  @ViewChild('drawer') private drawer?: HwDrawerComponent;
  protected changed(open: boolean) { this.open = open; this.openChange.emit(open); }
  show(trigger?: HTMLElement) { this.drawer?.show(trigger); }
  close() { this.drawer?.close(); }
  protected readonly kind = getNavigationItemKind; protected readonly entries = getNavigationGroupEntries; protected readonly isOpen = isNavigationGroupOpen;
  /** Closes after a link was followed: by the browser, or by the application's router through core bindLinkNavigation,
   * which prevents the default although the navigation went ahead. Returns nothing, so Angular never cancels the click. */
  protected routeActivation(event: MouseEvent): void {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || !(event.currentTarget as Element).contains(link) || link.closest('[aria-disabled="true"], [inert]')) return;
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    // A timer, not a microtask: during a user click a microtask runs as soon as this listener returns, before listeners on ancestors.
    setTimeout(() => { if ((!event.defaultPrevented || isLinkNavigationHandled(event)) && link.isConnected) this.close(); });
  }
}
