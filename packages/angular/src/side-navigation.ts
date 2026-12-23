import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, booleanAttribute, ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, inject, Injector, Input, Output, ViewChild } from '@angular/core';
import type { HeadingLevel } from '@hawiyah/core';
import { foldNavigation, getNavigationCurrentId, normalizeHeadingLevel, revealNavigationCurrent } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwNavigationList, navigationListOutlet, navigationListTemplate, type HwNavigationDrawerItem } from './navigation-list';
import { HwTexts } from './text';
import { hostHasName, injectHostAttribute } from './host-attributes';

export type HwSideNavigationItem = HwNavigationDrawerItem;
/** The page list of NavigationDrawer outside a drawer. The host element is the navigation landmark, because a sticky box must
 * be the child of the application's column. Header and footer are always rendered, because a component cannot know whether
 * something is projected; the stylesheet hides an empty one. */
@Component({ selector: 'hw-side-navigation, nav[hwSideNavigation]', standalone: true, imports: [HwIconComponent, NgTemplateOutlet], host: { class: 'hw-side-navigation hw-navigation-drawer-nav', '[attr.role]': 'role', '[attr.data-sticky]': "sticky ? 'true' : null", '[attr.data-surface]': 'surface', '[attr.data-collapsible]': "collapsible ? 'true' : null", '[attr.data-open]': 'collapsible ? open : null' }, template: `@if (collapsible) {<button #toggle type="button" class="hw-button hw-side-navigation-toggle" data-variant="secondary" [attr.aria-expanded]="open" [attr.aria-controls]="part('header') + ' ' + part('body') + ' ' + part('footer')" (click)="setOpen(!open)"><hw-icon name="menu-01" />{{ texts.need('label', label, 'collapsible is set') }}</button>}<div class="hw-side-navigation-header" [attr.id]="part('header')"><ng-content select="[hwSideNavigationHeader]" /></div><div #body class="hw-side-navigation-body" [attr.id]="part('body')">${navigationListOutlet()}</div><div class="hw-side-navigation-footer" [attr.id]="part('footer')"><ng-content select="[hwSideNavigationFooter]" /></div>${navigationListTemplate}` })
export class HwSideNavigationComponent extends HwNavigationList {
  /** The same array NavigationDrawer takes. The application marks the current page with `current` on each route change. */
  @Input({ required: true }) override items: readonly HwNavigationDrawerItem[] = [];
  /** Accessible name of the navigation landmark. Required unless the element itself carries aria-label or aria-labelledby.
   * While it is given it is the aria-label of the element; give one source of the name. With `collapsible` it is also the
   * text of the button. */
  @Input() label = '';
  private readonly name = injectHostAttribute('aria-label');
  /** From 64rem the navigation stays in view and scrolls inside its own box. */
  @Input({ transform: booleanAttribute }) sticky = false;
  /** White is for a dark or busy page around the navigation, grey for a light one. */
  @Input() surface?: 'default' | 'muted';
  /** Level of the headings of sections, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get sectionLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  /** Below 64rem the list folds behind a button that shows `label`. From 64rem it always stands open. */
  @Input({ transform: booleanAttribute }) collapsible = false;
  /** Whether a collapsible navigation is unfolded. */
  @Input({ transform: booleanAttribute }) open = false;
  @Output() readonly openChange = new EventEmitter<boolean>();
  protected readonly component = 'hw-side-navigation';
  protected readonly texts = new HwTexts(this.component);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly changeDetector = inject(ChangeDetectorRef);
  @ViewChild('toggle') private toggle?: ElementRef<HTMLElement>;
  @ViewChild('body') private body?: ElementRef<HTMLElement>;
  /** A nav element is the landmark already; any other host is given the role. */
  protected readonly role = this.host.tagName.toLowerCase() === 'nav' ? null : 'navigation';
  protected part(region: string): string | null { return this.collapsible ? `${this.listId}-${region}` : null; }
  protected setOpen(open: boolean): void { if (open === this.open) return; this.open = open; this.openChange.emit(open); this.changeDetector.markForCheck(); }
  @HostListener('click', ['$event']) @HostListener('keydown', ['$event']) protected fold(event: Event): void {
    if (this.collapsible && this.open) foldNavigation(event, this.host, this.toggle?.nativeElement, () => this.setOpen(false));
  }
  private revealed?: string;
  /** In the browser only: the current link comes into view inside the navigation's own scroll box, after the first render,
   * once the DOM shows a new current page, and when what hides it opens. In a low window header, list and footer scroll
   * together, so the box is the host itself. The page never scrolls and focus never moves. */
  private reveal(): void { if (this.currentShown && !revealNavigationCurrent(this.body?.nativeElement)) revealNavigationCurrent(this.host); }
  override ngDoCheck(): void {
    super.ngDoCheck();
    this.name.set(this.label || null);
    if (!this.label && !hostHasName(this.host)) this.texts.need('label', this.label);
    const now = `${getNavigationCurrentId(this.items)} ${this.currentShown} ${this.open}`;
    if (now !== this.revealed) { this.revealed = now; afterNextRender(() => { this.reveal(); }, { injector: this.injector }); }
  }
}
