import { afterNextRender, booleanAttribute, Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild, inject } from '@angular/core';
import { getPortalBranchSummary, normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { headingTemplate } from './heading-template';
import { bindAngularFragmentLinks } from './fragment-links';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HwTexts, reportUnnamedBrand } from './text';

export interface HwPortalNavLink { label: string; href: string; current?: boolean; }
export interface HwPortalNavItem extends HwPortalNavLink {
  groups?: readonly { label?: string; links: readonly HwPortalNavLink[] }[];
}
@Component({selector: 'hw-portal-header', exportAs: 'hwPortalHeader', standalone: true, imports: [HwIconComponent, NgTemplateOutlet], template: `<header class="hw-portal-header">
  @if (mainId) {<a class="hw-skip-link" [attr.href]="fragment(mainId)">{{ texts.need('skipLabel', skipLabel, 'mainId is set') }}</a>}
  <div class="hw-portal-notice"><ng-content select="[hwPortalNotice]" /></div>
  <ng-template #brandContent><ng-content select="[hwBrand]" />@if (brand) {<span>{{ brand }}</span>}</ng-template>@if (homeHref) {<a #brandElement class="hw-portal-brand" [attr.href]="homeHref" [attr.aria-label]="brandLabel || null"><ng-container [ngTemplateOutlet]="brandContent" /></a>} @else {<div #brandElement class="hw-portal-brand" [attr.role]="brandLabel ? 'img' : null" [attr.aria-label]="brandLabel || null"><ng-container [ngTemplateOutlet]="brandContent" /></div>}
  @if (links.length) {
    <button #menuToggle class="hw-button hw-portal-menu-toggle" type="button" [attr.aria-expanded]="open" [attr.aria-controls]="navigationId" (click)="toggleMenu()"><hw-icon [name]="open ? 'cancel-01' : 'menu-01'" />{{ texts.need('menuLabel', menuLabel) }}</button>
    <nav [id]="navigationId" [attr.aria-label]="texts.need('navigationLabel', navigationLabel)" [attr.data-open]="open"><ul>
      @for (item of links; track item.href) {<li>
        @if (hasGroups(item)) {
          <details #details data-hw-portal-branch class="hw-portal-branch" [attr.data-current]="item.current || hasCurrentChild(item) || null" [open]="branch === details">
            <summary (click)="toggleBranch($event, details)">{{ item.label }}</summary>
            <div class="hw-portal-branch-panel">
              <a class="hw-link hw-portal-branch-overview" [href]="item.href" [attr.aria-current]="item.current && !hasCurrentChild(item) ? 'page' : null" (click)="close()">{{ item.label }}</a>
              @for (group of item.groups; track $index) {@if (group.links.length) {
                <section class="hw-portal-branch-group">@if (group.label) {${headingTemplate('titleLevel', '{{ group.label }}')}}
                  <ul>@for (link of group.links; track link.href) {<li><a class="hw-link" [href]="link.href" [attr.aria-current]="link.current ? 'page' : null" (click)="close()">{{ link.label }}</a></li>}</ul>
                </section>
              }}
            </div>
          </details>
        } @else {<a class="hw-link" [href]="item.href" [attr.aria-current]="item.current ? 'page' : null" (click)="close()">{{ item.label }}</a>}
      </li>}
    </ul></nav>
  }
  <div class="hw-portal-header-actions"><ng-content /></div>
</header>`})
export class HwPortalHeaderComponent {
  /** Level of the group labels in a branch of the navigation, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  /** Plain brand text. Optional: projected [hwBrand] artwork can stand alone, and brandLabel then names it. */
  @Input() brand = '';
  /** Accessible name of the brand, for artwork without text. Nothing is added when it is omitted. */
  @Input() brandLabel = '';
  /** An empty homeHref renders the brand as a div, not a link; brandLabel then gives it role="img" and its name. */
  @Input() homeHref = '/';
  /** Id of the main landmark. The skip link is rendered only when it is set, and then needs skipLabel. */
  @Input() mainId = ''; @Input() skipLabel = '';
  @Input() menuLabel = ''; @Input({required: true}) navigationLabel = '';
  @Input() navigationId = injectId('hw-portal-navigation'); @Input() links: readonly HwPortalNavItem[] = [];
  protected readonly texts = new HwTexts('hw-portal-header');
  @ViewChild('brandElement') private brandElement?: ElementRef<HTMLElement>;
  constructor() {
    bindAngularFragmentLinks(':scope > .hw-portal-header > a.hw-skip-link');
    afterNextRender(() => reportUnnamedBrand('hw-portal-header', this.brandElement?.nativeElement));
  }
  protected fragment(id: string): string { return `#${encodeURIComponent(id)}`; }
  /** The disclosure of the navigation below 48rem; above it the links are always visible. */
  @Input({transform: booleanAttribute}) open = false;
  @Output() readonly openChange = new EventEmitter<boolean>();
  private setOpen(next: boolean): void { if (this.open === next) return; this.open = next; this.openChange.emit(next); }
  protected branch?: HTMLDetailsElement;
  /** The branch heading under a press that has not produced its click yet: that click opens it and closes the others. */
  private pressed: HTMLElement | null = null;
  @ViewChild('menuToggle') private menuToggle?: ElementRef<HTMLButtonElement>;
  private readonly host = inject(ElementRef<HTMLElement>);
  protected hasGroups(item: HwPortalNavItem) { return item.groups?.some(group => group.links.length); }
  protected hasCurrentChild(item: HwPortalNavItem) { return item.groups?.some(group => group.links.some(link => link.current)); }
  protected toggleBranch(event: MouseEvent, details: HTMLDetailsElement) {
    event.preventDefault();
    this.branch = this.branch === details ? undefined : details;
    this.pressed = null;
  }
  /** Closes the menu and the open branch, for example after a client-side route change. */
  close() { this.branch = undefined; this.setOpen(false); }
  /** Returns nothing: Angular cancels an event whose template listener returns false. */
  protected toggleMenu(): void { this.branch = undefined; this.setOpen(!this.open); }
  @HostListener('document:pointercancel') protected released() { this.pressed = null; }
  @HostListener('keydown', ['$event']) protected keydown(event: KeyboardEvent) {
    this.pressed = null;
    if (event.defaultPrevented || event.key !== 'Escape') return;
    if (this.branch?.isConnected) {
      event.preventDefault(); event.stopPropagation();
      const summary = this.branch.querySelector<HTMLElement>(':scope > summary');
      this.branch = undefined; summary?.focus();
    } else if (this.open) {
      event.preventDefault(); event.stopPropagation(); this.close(); this.menuToggle?.nativeElement.focus();
    }
  }
  @HostListener('document:pointerdown', ['$event']) protected outside(event: PointerEvent) {
    const target = event.target as Node;
    // A press on a branch heading closes nothing by itself: the heading would move away before its click.
    this.pressed = getPortalBranchSummary(event.target, this.host.nativeElement);
    if (!this.pressed && !this.branch?.contains(target)) this.branch = undefined;
    if (!this.host.nativeElement.contains(target)) this.setOpen(false);
  }
  @HostListener('focusout', ['$event']) protected focusout(event: FocusEvent) {
    const target = (event.relatedTarget ?? this.host.nativeElement.ownerDocument.activeElement) as Node | null;
    if (!this.pressed?.contains(target) && !this.branch?.contains(target)) this.branch = undefined;
    if (!this.host.nativeElement.contains(target)) this.setOpen(false);
  }
}
