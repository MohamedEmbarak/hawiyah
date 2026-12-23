import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel, whenLinkFollowed } from '@hawiyah/core/internal';
import { HwDrawerComponent } from './drawer';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HwNavigationList, navigationListOutlet, navigationListTemplate, type HwNavigationDrawerItem } from './navigation-list';
import { HW_TEXT_OWNER, HwTexts } from './text';

export type { HwNavigationDrawerItem } from './navigation-list';
// The input named title is not a native tooltip on the wrapper element.
@Component({ selector: 'hw-navigation-drawer', exportAs: 'hwNavigationDrawer', standalone: true, imports: [HwDrawerComponent, HwIconComponent, NgTemplateOutlet], viewProviders: [{ provide: HW_TEXT_OWNER, useValue: 'hw-navigation-drawer' }], host: { class: 'hw-navigation-drawer-host', '[attr.title]': 'null', '[attr.data-surface]': 'surface' }, template: `
  <hw-drawer #drawer [title]="title" [titleId]="titleId" [description]="description" [headingLevel]="headingLevel" [open]="open" [side]="side" [closeLabel]="closeLabel" [closeOnBackdrop]="closeOnBackdrop" (openChange)="changed($event)">
    <div class="hw-navigation-drawer-user"><ng-content select="[hwNavigationDrawerUser]" /></div>
    <nav class="hw-navigation-drawer-nav" [attr.aria-label]="texts.need('navigationLabel', navigationLabel)" (click)="linkFollowed($event)">${navigationListOutlet()}</nav>
    <div hwDrawerFooter><ng-content select="[hwNavigationDrawerFooter]" /></div>
  </hw-drawer>
  ${navigationListTemplate}` })
export class HwNavigationDrawerComponent extends HwNavigationList {
  @Input({ required: true }) title = '';
  @Input() override items: readonly HwNavigationDrawerItem[] = [];
  /** Id of the drawer title, which names the dialog. Generated when omitted. */
  @Input() titleId = injectId('hw-navigation-drawer-title');
  /** A paragraph at the start of the body that describes the dialog. */
  @Input() description = '';
  /** Level of the title, 1 to 6. The headings of sections stand one level below it. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get sectionLevel() { return normalizeHeadingLevel(this.headingLevel, 2, 1); }
  /** Name of the navigation landmark. */
  @Input({ required: true }) navigationLabel = '';
  /** Accessible name of the close button. */
  @Input() closeLabel = '';
  protected readonly component = 'hw-navigation-drawer';
  protected readonly texts = new HwTexts(this.component);
  @Input() side: 'start' | 'end' = 'start';
  /** White is for a dark or busy page behind the drawer, grey for a light one. */
  @Input() surface?: 'default' | 'muted';
  @Input({ transform: booleanAttribute }) open = false;
  @Input({ transform: booleanAttribute }) closeOnBackdrop = true;
  @Output() readonly openChange = new EventEmitter<boolean>();
  @ViewChild('drawer') private drawer?: HwDrawerComponent;
  protected changed(open: boolean) { this.open = open; this.openChange.emit(open); }
  show(trigger?: HTMLElement) { this.drawer?.show(trigger); }
  close() { this.drawer?.close(); }
  /** Returns nothing, so Angular never cancels the click. */
  protected linkFollowed(event: MouseEvent): void { whenLinkFollowed(event, event.currentTarget as Element, () => this.close()); }
}
