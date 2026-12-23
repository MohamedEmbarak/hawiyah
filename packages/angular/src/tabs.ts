import { booleanAttribute, ChangeDetectorRef, Component, ContentChildren, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren, inject, signal } from '@angular/core';
import { getDirection } from '@hawiyah/core';
import type { Direction, IconName, Orientation } from '@hawiyah/core';
import { getNextEnabledIndex, observeTabOverflow } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { injectIsBrowser } from './platform';
import { injectId } from './ids';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

/** Renders its own panel, so projected content stays in the view that declares it and
 * the tabset can be hydrated after server rendering. */
@Component({ selector: 'hw-tab', standalone: true, template: `<section class="hw-tab-panel" role="tabpanel" tabindex="0" [attr.id]="panelId() || null" [attr.aria-labelledby]="tabId() || null" [hidden]="!active()"><ng-content /></section>` })
export class HwTabComponent {
  @Input({required: true}) value = '';
  /** Names the tab. */
  @Input({required: true}) label = '';
  /** An icon before the label. It is decoration: the label names the tab. */
  @Input() icon?: IconName;
  @Input({transform: booleanAttribute}) disabled = false;
  /** @internal Panel identity and visibility, assigned by the owning tabset once it has ordered its tabs. */
  readonly panelId = signal('');
  /** @internal */ readonly tabId = signal('');
  /** @internal */ readonly active = signal(false);
  /** @internal Notifies the owning tabset when projected input state changes. */
  readonly stateChanges = new EventEmitter<void>();
  ngOnChanges(): void {this.stateChanges.emit();}
}

/** What a tab shows, in the row and in the menu. */
const tabContent = `@if (tab.icon) {<hw-icon [name]="tab.icon" size="sm" /><span class="hw-tab-label">{{ tab.label }}</span>} @else {{{ tab.label }}}`;

@Component({ selector: 'hw-tabs', standalone: true, imports: [HwIconComponent],
  template: `<div class="hw-tabs" [attr.dir]="dir || null" [attr.data-orientation]="orientation === 'vertical' ? 'vertical' : null"><div #tabBar class="hw-tab-bar" [attr.data-hw-overflow]="overflow" [attr.data-orientation]="orientation" [attr.data-truncated]="hiddenTabs().length ? 'true' : null">
  <div class="hw-tab-list" [attr.data-hw-overflow]="overflow" role="tablist" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.aria-orientation]="orientation">@for (tab of tabs; track tab.value; let i = $index) {<button #tabButton class="hw-tab" type="button" role="tab" [id]="tabId(i)" [attr.aria-controls]="panelId(i)" [attr.aria-selected]="activeValue === tab.value" [attr.data-hw-overflow-hidden]="hiddenTabs().includes(i) ? 'true' : null" [attr.aria-hidden]="hiddenTabs().includes(i) || null" [disabled]="tab.disabled" [tabIndex]="!hiddenTabs().includes(i) && focusValue === tab.value ? 0 : -1" (click)="select(tab.value)" (focus)="focusedValue = tab.value" (keydown)="keydown($event, i)">${tabContent}</button>}</div>
  <details #overflowDetails class="hw-tabs-overflow" [hidden]="!hiddenTabs().length" (keydown)="overflowKey($event)"><summary class="hw-tab-overflow-trigger" [attr.aria-label]="overflow === 'menu' ? texts.need('overflowLabel', overflowLabel, 'overflow is menu') : null" [attr.data-active]="overflowActive || null">…</summary><div class="hw-tab-overflow-menu">@for (i of hiddenTabs(); track i) {@if (tabs.get(i); as tab) {<button type="button" class="hw-tab-overflow-item" [attr.data-hw-overflow-value]="tab.value" [disabled]="tab.disabled" [attr.aria-pressed]="tab.value === activeValue" (click)="overflowSelect(tab.value)">${tabContent}</button>}}</div></details>
  </div><ng-content /></div>` })
export class HwTabsComponent extends HwNamedRoot {
  @Input() id = injectId('hw-tabs');
  @Input() value = '';
  @Input() orientation: Orientation = 'horizontal';
  @Input() dir?: Direction;
  @Input() activationMode: 'automatic' | 'manual' = 'automatic';
  @Input() overflow: 'menu' | 'scroll' = 'menu';
  /** Accessible name of the overflow disclosure. Required unless overflow is 'scroll'. */
  @Input() overflowLabel = '';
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
  private tabSubscriptions: Array<{unsubscribe(): void}> = [];
  private tabsSubscription?: {unsubscribe(): void};
  private outside = (event: Event) => {if (!this.tabBar?.nativeElement.contains(event.target as Node)) this.closeOverflow();};
  protected readonly hiddenTabs = signal<readonly number[]>([]);
  protected focusedValue = '';
  protected get activeValue(): string { return this.tabs?.find(tab => tab.value === this.value && !tab.disabled)?.value ?? this.tabs?.find(tab => !tab.disabled)?.value ?? ''; }
  protected get focusValue(): string { const visible = this.tabs?.filter((tab, index) => !tab.disabled && !this.hiddenTabs().includes(index)) ?? []; return visible.find(tab => tab.value === this.focusedValue)?.value ?? visible.find(tab => tab.value === this.activeValue)?.value ?? visible[0]?.value ?? ''; }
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
    this.tabs?.forEach((tab, index) => { tab.panelId.set(this.panelId(index)); tab.tabId.set(this.tabId(index)); tab.active.set(tab.value === active); });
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
  ngAfterViewChecked(): void {
    this.overflowObserver?.refresh();
    if (this.previousActive !== this.activeValue) {this.previousActive = this.activeValue; this.closeOverflow();}
    const destination = this.pendingFocus; this.pendingFocus = undefined;
    if (destination?.kind === 'summary') this.overflowDetails?.nativeElement.querySelector('summary')?.focus();
    else if (destination?.kind === 'tab') this.buttons?.get(this.tabs.toArray().findIndex(tab => tab.value === (destination.value ?? this.focusValue)))?.nativeElement.focus();
    else if (destination?.kind === 'menu') [...(this.overflowDetails?.nativeElement.querySelectorAll<HTMLElement>('[data-hw-overflow-value]') ?? [])].find(button => button.dataset.hwOverflowValue === destination.value)?.focus();
    else {const focusedElement = this.host.nativeElement.ownerDocument.activeElement; if (focusedElement?.getAttribute('data-hw-overflow-hidden') === 'true' && this.tabBar?.nativeElement.contains(focusedElement)) this.overflowDetails?.nativeElement.querySelector('summary')?.focus();}
  }
  ngOnDestroy(): void {this.overflowObserver?.destroy();this.tabsSubscription?.unsubscribe();this.tabSubscriptions.forEach(subscription => subscription.unsubscribe()); this.host.nativeElement.ownerDocument.removeEventListener('click', this.outside);}
  private closeOverflow(): void {if (this.overflowDetails) this.overflowDetails.nativeElement.open = false;}
  protected overflowSelect(value: string): void {if (!this.tabs.find(tab => tab.value === value && !tab.disabled)) return; this.select(value); this.closeOverflow(); this.overflowDetails?.nativeElement.querySelector('summary')?.focus();}
  protected overflowKey(event: KeyboardEvent): void {if (event.key === 'Escape' && this.overflowDetails?.nativeElement.open) {event.preventDefault(); this.closeOverflow(); this.overflowDetails.nativeElement.querySelector('summary')?.focus();}}
  protected tabId(index: number): string { return `${this.id}-tab-${index}`; }
  protected panelId(index: number): string { return `${this.id}-panel-${index}`; }
  protected select(value: string): void { if (!this.tabs.find(tab => tab.value === value && !tab.disabled)) return; this.value = value; this.focusedValue = value; this.syncPanels(); this.valueChange.emit(value); }
  protected keydown(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const keys = this.orientation === 'vertical' ? ['ArrowUp', 'ArrowDown', 'Home', 'End'] : ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next = getNextEnabledIndex(index, event.key, this.tabs.map((tab, i) => ({disabled: tab.disabled || this.hiddenTabs().includes(i)})), this.dir ?? getDirection(this.host.nativeElement), this.orientation);
    const tab = this.tabs.get(next); if (!tab) return;
    this.focusedValue = tab.value; this.buttons.get(next)?.nativeElement.focus();
    if (this.activationMode === 'automatic') this.select(tab.value);
  }
}
