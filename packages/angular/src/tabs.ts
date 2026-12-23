import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectorRef, Component, ContentChild, ContentChildren, Directive, ElementRef, EventEmitter, Input, Output, QueryList, TemplateRef, ViewChild, ViewChildren, inject, signal } from '@angular/core';
import { getDirection } from '@hawiyah/core';
import type { ContentMount, Direction, IconName, Orientation } from '@hawiyah/core';
import { getNextEnabledIndex, observeTabOverflow, revealInline } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { injectIsBrowser, preventDefault } from './platform';
import { injectId } from './ids';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

/** What a tab shows in place of its `label`, in the row and in the menu: `<ng-template hwTabLabel let-selected>` inside
 * `hw-tab`. It names the tab, and holds no link, button or field. */
@Directive({ selector: 'ng-template[hwTabLabel]', exportAs: 'hwTabLabel', standalone: true })
export class HwTabLabelDirective {
  /** @internal */ readonly template = inject<TemplateRef<{ $implicit: boolean }>>(TemplateRef);
  static ngTemplateContextGuard(_directive: HwTabLabelDirective, context: unknown): context is { $implicit: boolean } { return true; }
}
/** Content of a panel that is rendered when `mount` of the tabs says so: `<ng-template hwTabContent>` inside `hw-tab`. */
@Directive({ selector: 'ng-template[hwTabContent]', exportAs: 'hwTabContent', standalone: true })
export class HwTabContentDirective {
  /** @internal */ readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Renders its own panel, so projected content stays in the view that declares it and
 * the tabset can be hydrated after server rendering. */
@Component({ selector: 'hw-tab', exportAs: 'hwTab', standalone: true, imports: [NgTemplateOutlet], template: `<section class="hw-tab-panel" role="tabpanel" tabindex="0" [attr.id]="panelId() || null" [attr.aria-labelledby]="tabId() || null" [hidden]="!active()"><ng-content />@if (content && mounted()) {<ng-container [ngTemplateOutlet]="content.template" />}</section>` })
export class HwTabComponent {
  @Input({required: true}) value = '';
  /** Names the tab. */
  @Input({required: true}) label = '';
  /** An icon before the label. It is decoration: the label names the tab. */
  @Input() icon?: IconName;
  /** The tab can be reached and is announced as unavailable. It cannot be selected. */
  @Input({transform: booleanAttribute}) disabled = false;
  /** @internal */ @ContentChild(HwTabLabelDirective, {descendants: false}) shown?: HwTabLabelDirective;
  /** @internal */ @ContentChild(HwTabContentDirective, {descendants: false}) content?: HwTabContentDirective;
  /** @internal Panel identity and visibility, assigned by the owning tabset once it has ordered its tabs. */
  readonly panelId = signal('');
  /** @internal */ readonly tabId = signal('');
  /** @internal */ readonly active = signal(false);
  /** @internal Whether the content of `hwTabContent` is rendered. */
  readonly mounted = signal(false);
  /** @internal Notifies the owning tabset when projected input state changes. */
  readonly stateChanges = new EventEmitter<void>();
  ngOnChanges(): void {this.stateChanges.emit();}
}

/** What a tab shows, in the row and in the menu. */
const label = `@if (tab.shown) {<ng-container [ngTemplateOutlet]="tab.shown.template" [ngTemplateOutletContext]="{$implicit: activeValue === tab.value}" />} @else {{{ tab.label }}}`;
const tabContent = `@if (tab.icon) {<hw-icon [name]="tab.icon" size="sm" /><span class="hw-tab-label">${label}</span>} @else {${label}}`;

@Component({ selector: 'hw-tabs', exportAs: 'hwTabs', standalone: true, imports: [HwIconComponent, NgTemplateOutlet],
  template: `<div class="hw-tabs" [attr.dir]="dir || null" [attr.data-orientation]="orientation === 'vertical' ? 'vertical' : null" [attr.data-align]="align === 'start' ? null : align"><div #tabBar class="hw-tab-bar" [attr.data-hw-overflow]="overflow" [attr.data-orientation]="orientation" [attr.data-truncated]="hiddenTabs().length ? 'true' : null">
  <div class="hw-tab-list" [attr.data-hw-overflow]="overflow" role="tablist" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.aria-orientation]="orientation" (focusout)="left($event)">@for (tab of tabs; track tab.value; let i = $index) {<button #tabButton class="hw-tab" type="button" role="tab" [id]="tabId(i)" [attr.aria-controls]="panelId(i)" [attr.aria-selected]="activeValue === tab.value" [attr.data-hw-overflow-hidden]="hiddenTabs().includes(i) ? 'true' : null" [attr.aria-hidden]="hiddenTabs().includes(i) || null" [attr.aria-disabled]="tab.disabled || null" [tabIndex]="!hiddenTabs().includes(i) && focusValue === tab.value ? 0 : -1" (click)="select(tab.value)" (focus)="focusedValue = tab.value" (keydown)="keydown($event, i)">${tabContent}</button>}</div>
  <details #overflowDetails class="hw-tabs-overflow" [hidden]="!hiddenTabs().length" (keydown)="overflowKey($event)"><summary class="hw-tab-overflow-trigger" [attr.aria-label]="overflow === 'menu' ? texts.need('overflowLabel', overflowLabel, 'overflow is menu') : overflowLabel || null" [attr.data-active]="overflowActive || null">…</summary><div class="hw-tab-overflow-menu">@for (i of hiddenTabs(); track i) {@if (tabs.get(i); as tab) {<button type="button" class="hw-tab-overflow-item" [attr.data-hw-overflow-value]="tab.value" [attr.aria-disabled]="tab.disabled || null" [attr.aria-pressed]="tab.value === activeValue" (click)="overflowSelect(tab.value)">${tabContent}</button>}}</div></details>
  </div><div class="hw-tab-actions"><ng-content select="[hwTabsActions]" /></div><ng-content /></div>` })
export class HwTabsComponent extends HwNamedRoot {
  @Input() id = injectId('hw-tabs');
  @Input() value = '';
  @Input() orientation: Orientation = 'horizontal';
  @Input() dir?: Direction;
  @Input() activationMode: 'automatic' | 'manual' = 'automatic';
  @Input() overflow: 'menu' | 'scroll' = 'menu';
  /** Accessible name of the overflow disclosure. Required unless overflow is 'scroll'. */
  @Input() overflowLabel = '';
  /** Where the tabs stand in a row that is wider than they are. `fill` shares the whole width among them. */
  @Input() align: 'start' | 'center' | 'end' | 'fill' = 'start';
  /** When the content of `<ng-template hwTabContent>` is rendered. Content without it is always there, and so are the panels. */
  @Input() mount: ContentMount = 'all';
  @Output() readonly valueChange = new EventEmitter<string>();
  @ContentChildren(HwTabComponent) protected tabs!: QueryList<HwTabComponent>;
  @ViewChildren('tabButton') private buttons!: QueryList<ElementRef<HTMLButtonElement>>;
  @ViewChild('tabBar') private tabBar?: ElementRef<HTMLElement>;
  @ViewChild('overflowDetails') private overflowDetails?: ElementRef<HTMLDetailsElement>;
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly browser = injectIsBrowser();
  protected readonly texts = new HwTexts('hw-tabs');
  private overflowObserver?: ReturnType<typeof observeTabOverflow>;
  private pendingFocus?: {kind: 'summary' | 'tab' | 'menu'; value?: string};
  private previousActive = '';
  /** For which tab, and in which layout, the row was last scrolled. */
  private revealed?: string;
  private tabSubscriptions: Array<{unsubscribe(): void}> = [];
  private tabsSubscription?: {unsubscribe(): void};
  private outside = (event: Event) => {if (!this.tabBar?.nativeElement.contains(event.target as Node)) this.closeOverflow();};
  protected readonly hiddenTabs = signal<readonly number[]>([]);
  protected focusedValue = '';
  protected get activeValue(): string { return this.tabs?.find(tab => tab.value === this.value && !tab.disabled)?.value ?? this.tabs?.find(tab => !tab.disabled)?.value ?? ''; }
  /** Tab enters the list at the selected tab. While the focus is in the list, its place is the tab that has it, also an unavailable one. */
  protected get focusValue(): string { const inRow = this.tabs?.filter((_, index) => !this.hiddenTabs().includes(index)) ?? []; return (inRow.find(tab => tab.value === this.focusedValue) ?? inRow.find(tab => tab.value === this.activeValue) ?? inRow.find(tab => !tab.disabled))?.value ?? ''; }
  protected get overflowActive(): boolean {return this.hiddenTabs().some(index => this.tabs?.get(index)?.value === this.activeValue);}
  ngAfterContentInit(): void {
    const bind = () => {
      this.tabSubscriptions.forEach(subscription => subscription.unsubscribe());
      this.tabSubscriptions = this.tabs.map(tab => tab.stateChanges.subscribe(() => {this.changeDetector.markForCheck();this.overflowObserver?.refresh();}));
      this.changeDetector.markForCheck(); this.overflowObserver?.refresh();
    };
    bind(); this.tabsSubscription = this.tabs.changes.subscribe(bind);
  }
  ngAfterContentChecked(): void { this.syncPanels(); }
  /** Each hw-tab renders its panel; the tabset supplies the identifiers and the selection. */
  private syncPanels(): void {
    const active = this.activeValue;
    this.tabs?.forEach((tab, index) => {
      tab.panelId.set(this.panelId(index)); tab.tabId.set(this.tabId(index)); tab.active.set(tab.value === active);
      tab.mounted.set(this.mount === 'all' || tab.value === active || this.mount === 'visited' && tab.mounted());
    });
  }
  ngAfterViewInit(): void {
    // Overflow measurement and outside-click handling need layout and a user; a server render has neither.
    if (!this.browser) return;
    const node = this.tabBar!.nativeElement;
    this.overflowObserver = observeTabOverflow(node, () => this.buttons.toArray().map(button => button.nativeElement), () => this.overflow === 'menu' && this.orientation === 'horizontal', next => {
      const focusedElement = node.ownerDocument.activeElement;
      const menuValue = (focusedElement as HTMLElement | null)?.dataset.hwOverflowValue;
      const itemIndex = this.tabs.toArray().findIndex(tab => tab.value === menuValue);
      if (menuValue !== undefined && itemIndex >= 0 && next.includes(itemIndex)) this.pendingFocus = {kind:'menu',value:menuValue};
      else {
        if (menuValue !== undefined && itemIndex >= 0) this.pendingFocus = {kind:'tab',value:menuValue};
        else if (next.some(index => this.buttons.get(index)?.nativeElement === focusedElement)) this.pendingFocus = {kind:'summary'};
        else if (this.overflowDetails?.nativeElement.contains(focusedElement)) this.pendingFocus = {kind:next.length ? 'summary' : 'tab'};
        this.closeOverflow();
      }
      // The signal alone would render this view without its ngAfterViewChecked, which returns the focus.
      this.hiddenTabs.set(next); this.changeDetector.markForCheck();
    });
    node.ownerDocument.addEventListener('click', this.outside);
  }
  /** Brings a tab into view where the row scrolls. While tabs stand in the menu, all others are in view. */
  private reveal(value: string, smooth: boolean): void {
    const button = this.buttons.get(this.tabs.toArray().findIndex(tab => tab.value === value))?.nativeElement;
    if (button && this.orientation === 'horizontal' && !this.hiddenTabs().length) revealInline(button.parentElement!, button, { smooth });
  }
  ngAfterViewChecked(): void {
    this.overflowObserver?.refresh();
    const place = `${this.activeValue}\n${this.orientation}\n${this.hiddenTabs().length > 0}`;
    if (this.browser && this.revealed !== place) { this.reveal(this.activeValue, !!this.previousActive && this.previousActive !== this.activeValue); this.revealed = place; }
    if (this.previousActive !== this.activeValue) {this.previousActive = this.activeValue; this.closeOverflow();}
    const destination = this.pendingFocus; this.pendingFocus = undefined;
    if (destination?.kind === 'summary') this.overflowDetails?.nativeElement.querySelector('summary')?.focus();
    else if (destination?.kind === 'tab') this.buttons?.get(this.tabs.toArray().findIndex(tab => tab.value === (destination.value ?? this.focusValue)))?.nativeElement.focus();
    else if (destination?.kind === 'menu') [...(this.overflowDetails?.nativeElement.querySelectorAll<HTMLElement>('[data-hw-overflow-value]') ?? [])].find(button => button.dataset.hwOverflowValue === destination.value)?.focus();
    else {const focusedElement = this.host.nativeElement.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && this.tabBar?.nativeElement.contains(focusedElement)) this.overflowDetails?.nativeElement.querySelector('summary')?.focus();}
  }
  ngOnDestroy(): void {this.overflowObserver?.destroy();this.tabsSubscription?.unsubscribe();this.tabSubscriptions.forEach(subscription => subscription.unsubscribe()); this.host.nativeElement.ownerDocument.removeEventListener('click', this.outside);}
  /** Moves the focus to the tab in the tab order, or to the button of the menu while no tab in the row can be chosen. */
  focus(options?: FocusOptions): void { this.tabBar?.nativeElement.querySelector<HTMLElement>('[role="tab"][tabindex="0"], summary')?.focus(options); }
  private closeOverflow(): void {if (this.overflowDetails) this.overflowDetails.nativeElement.open = false;}
  protected overflowSelect(value: string): void {if (!this.tabs.find(tab => tab.value === value && !tab.disabled)) return; this.select(value); this.closeOverflow(); this.overflowDetails?.nativeElement.querySelector('summary')?.focus();}
  protected overflowKey(event: KeyboardEvent): void {if (event.key === 'Escape' && this.overflowDetails?.nativeElement.open) {preventDefault(event); this.closeOverflow(); this.overflowDetails.nativeElement.querySelector('summary')?.focus();}}
  protected tabId(index: number): string { return `${this.id}-tab-${index}`; }
  protected panelId(index: number): string { return `${this.id}-panel-${index}`; }
  protected select(value: string): void { if (value === this.activeValue || !this.tabs.find(tab => tab.value === value && !tab.disabled)) return; this.value = value; this.syncPanels(); this.valueChange.emit(value); }
  /** The focus has left the list, not only the tab. */
  protected left(event: FocusEvent): void { if (!(event.currentTarget as Element).contains(event.relatedTarget as Node | null)) this.focusedValue = ''; }
  protected keydown(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const keys = this.orientation === 'vertical' ? ['ArrowUp', 'ArrowDown', 'Home', 'End'] : ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    preventDefault(event);
    const next = getNextEnabledIndex(index, event.key, this.tabs.map((_, i) => ({disabled: this.hiddenTabs().includes(i)})), this.dir ?? getDirection(this.host.nativeElement), this.orientation);
    const tab = this.tabs.get(next); if (!tab) return;
    this.focusedValue = tab.value; this.buttons.get(next)?.nativeElement.focus(); this.reveal(tab.value, true);
    if (this.activationMode === 'automatic') this.select(tab.value);
  }
}
