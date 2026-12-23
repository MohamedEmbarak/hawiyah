import {booleanAttribute, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, ViewChild, inject} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {normalizeHeadingLevel, observeContentNavigation} from '@hawiyah/core/internal';
import type {ContentNavigationItem, HeadingLevel} from '@hawiyah/core';
import {headingTemplate} from './heading-template';
import {injectIsBrowser} from './platform';
import {bindAngularFragmentLinks} from './fragment-links';
import {HwIconComponent} from './icon';
import {injectId} from './ids';
import {HwTexts} from './text';
import {HwNamedRoot} from './root-name';

export type HwContentNavigationItem = ContentNavigationItem;
@Component({selector: 'hw-content-navigation', exportAs: 'hwContentNavigation', standalone: true, imports: [HwIconComponent, NgTemplateOutlet], template: `
<nav #navigation class="hw-content-nav" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-sticky]="sticky || null" [attr.data-collapsible]="collapsible || null" [attr.data-open]="collapsible ? open : null">
  @if (showHeading && label) {${headingTemplate('titleLevel', `{{ collapsible ? '' : label }}@if (collapsible) {<span class="hw-content-nav-title">{{ label }}</span><ng-container [ngTemplateOutlet]="button" />}`, ' class="hw-content-nav-heading"')}} @else if (collapsible) {<ng-container [ngTemplateOutlet]="button" />}
  <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{items: items, nested: false}" />
</nav>
<ng-template #button><button #toggle type="button" class="hw-content-nav-toggle" [attr.aria-expanded]="open" [attr.aria-controls]="listId" (click)="setOpen(!open)">{{ texts.need('label', label, 'collapsible is set') }}<hw-icon name="arrow-down-01" /></button></ng-template>
<ng-template #list let-entries="items" let-nested="nested"><ul [class]="nested ? 'hw-content-nav-sublist' : 'hw-content-nav-list'" [attr.id]="collapsible && !nested ? listId : null">
  @for (item of entries; track item.id) {<li>
    @if (item.disabled) {<span class="hw-content-nav-link" role="link" aria-disabled="true" [attr.data-hw-section]="item.id"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">{{ item.label }}</span></span>}
    @else {<a class="hw-content-nav-link" [attr.href]="fragment(item.id)" [attr.data-hw-section]="item.id" [attr.aria-current]="current === item.id ? 'location' : null"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">{{ item.label }}</span></a>}
    @if (item.children?.length) {<ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{items: item.children, nested: true}" />}
  </li>}
</ul></ng-template>`})
export class HwContentNavigationComponent extends HwNamedRoot {
  @Input({required: true}) items: readonly HwContentNavigationItem[] = [];
  /** The address follows the reader: a followed link adds an entry to the history, so Back returns to the section before, and
   * scrolling to another section replaces the address. Off by default, so hash-routed applications keep their route. */
  @Input({transform: booleanAttribute}) updateHash = false;
  @Input({transform: booleanAttribute}) showHeading = true;
  /** Level of the heading, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() {return normalizeHeadingLevel(this.headingLevel, 2);}
  @Input({transform: booleanAttribute}) sticky = false;
  @Input() scrollRoot: HTMLElement | null = null;
  @Input() offset = 80;
  /** Below 1200px the list folds behind a button that shows `label`. From there on it always stands open. */
  @Input({transform: booleanAttribute}) collapsible = false;
  /** Whether a collapsible list is unfolded. */
  @Input({transform: booleanAttribute}) open = false;
  @Output() readonly openChange = new EventEmitter<boolean>();
  @Output() readonly currentChange = new EventEmitter<string>();
  @ViewChild('navigation') private navigation?: ElementRef<HTMLElement>;
  @ViewChild('toggle') private toggle?: ElementRef<HTMLElement>;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly browser = injectIsBrowser();
  private observer?: ReturnType<typeof observeContentNavigation>;
  protected current = '';
  protected readonly listId = injectId('hw-content-nav');
  protected readonly texts = new HwTexts('hw-content-navigation');
  /** The links keep the bare "#id" a server can know; in the browser core keeps each one resolving to the
   * current document under any <base href> and hands a plain activation to the section observer. */
  constructor() {
    super();
    bindAngularFragmentLinks('a.hw-content-nav-link', () => ({navigate: id => this.observer?.follow(id) ?? false}));
  }
  protected fragment(id: string): string {return `#${encodeURIComponent(id)}`;}
  protected setOpen(open: boolean): void {if (open === this.open) return; this.open = open; this.openChange.emit(open);}
  ngAfterViewInit(): void {if (!this.browser) return; this.observer = observeContentNavigation({navigation: this.navigation!.nativeElement, getItems: () => this.items, getScrollRoot: () => this.scrollRoot, offset: () => this.offset, updateHash: () => this.updateHash,
    // The page folds the list before it scrolls, because the sections below move up.
    fold: {button: () => this.toggle?.nativeElement, isOpen: () => this.collapsible && this.open, close: () => {this.setOpen(false); this.changeDetector.detectChanges();}},
    onCurrentChange: id => {this.current = id; this.currentChange.emit(id); this.changeDetector.markForCheck();}});}
  ngOnChanges(): void {this.observer?.refresh();}
  ngOnDestroy(): void {this.observer?.destroy();}
}
