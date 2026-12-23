import { booleanAttribute, ChangeDetectorRef, Component, DestroyRef, ElementRef, EventEmitter, inject, Input, numberAttribute, Output, signal, ViewChild } from '@angular/core';
import type { AppliedFilterItem } from '@hawiyah/core';
import { closeFilterPanel, hasText, observeFilterPanel, prepareAppliedFilterFocus } from '@hawiyah/core/internal';
import { forwardedAriaHost, hostHasName, injectHostAttribute } from './host-attributes';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { HwObservedEmitter, injectIsBrowser } from './platform';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

/** Call in an injection context: runs `reveal` when the browser reports an invalid control inside the host. The event
 * does not bubble, so it is heard while it is captured. The layout is read then, because until that Safari cannot focus a
 * control in what has just been opened. */
function onInvalidInside(reveal: () => void): void {
  if (!injectIsBrowser()) return;
  const host: HTMLElement = inject(ElementRef).nativeElement, invalid = () => { reveal(); host.getBoundingClientRect(); };
  host.addEventListener('invalid', invalid, true);
  inject(DestroyRef).onDestroy(() => host.removeEventListener('invalid', invalid, true));
}

/** A native form around the filters of a list. It must not be placed inside another form. The application projects the
 * controls and does the filtering. While an (applied) listener is bound it receives the data of the submitted form and the
 * native submission is prevented. (cleared) clears nothing by itself: the defaults of the form may be filters that are
 * applied already, so the application resets its own state. */
@Component({selector: 'hw-filter-panel', exportAs: 'hwFilterPanel', standalone: true, imports: [HwIconComponent], template: `<form class="hw-filter-panel" [attr.action]="action || null" [attr.method]="method" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-open]="open" (submit)="submit($event)"><button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md" [attr.aria-expanded]="open" [attr.aria-controls]="contentId" (click)="setOpen(!open)"><hw-icon name="filter-horizontal" />{{ texts.need('filterLabel', filterLabel) }}@if (activeMessage; as message) {{{ ' ' }}<span class="hw-filter-panel-count">{{ message }}</span>}</button><div class="hw-filter-panel-content" [id]="contentId"><ng-content /><div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">{{ texts.need('applyLabel', applyLabel) }}</button>@if (hasClearListener()) {<button type="button" class="hw-button" data-variant="ghost" data-size="md" (click)="cleared.emit()">{{ texts.need('clearLabel', clearLabel, 'a clear listener is bound') }}</button>}</div></div></form>`})
export class HwFilterPanelComponent extends HwNamedRoot {
  /** Text of the toggle, shown below 48rem. */
  @Input() filterLabel = '';
  /** Text shown in the toggle while activeCount is above 0. Required then. */
  @Input() getActiveMessage?: string | ((count: number) => string);
  @Input({transform: numberAttribute}) activeCount = 0;
  /** Text of the submit button. */
  @Input() applyLabel = '';
  /** Text of the clear button, which is rendered while a (cleared) listener is bound. Required then. */
  @Input() clearLabel = '';
  /** Address of the native submission, used while no (applied) listener is bound. */
  @Input() action = '';
  @Input() method: 'get' | 'post' = 'get';
  /** Whether the content shows below 48rem. From 48rem it always shows. */
  @Input({transform: booleanAttribute}) open = false;
  @Output() readonly openChange = new EventEmitter<boolean>();
  @Output() readonly applied = new EventEmitter<FormData>();
  protected readonly hasClearListener = signal(false);
  @Output() readonly cleared: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasClearListener.set(observed));
  protected readonly texts = new HwTexts('hw-filter-panel');
  protected readonly contentId = `${injectId('hw-filter-panel')}-content`;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement; private readonly browser = injectIsBrowser();
  private observer?: ReturnType<typeof observeFilterPanel>;
  // Shown at once: the browser looks for a control it can focus as soon as the event has been dispatched.
  private readonly reveal = () => { if (!this.open) { this.setOpen(true); this.changeDetector.detectChanges(); } };
  constructor() { super(); onInvalidInside(this.reveal); }
  // The window became narrower while a control of a closed panel had focus.
  ngAfterViewInit(): void { if (this.browser) this.observer = observeFilterPanel(this.host.querySelector('form')!, this.reveal); }
  ngOnDestroy(): void { this.observer?.destroy(); }
  protected get activeMessage(): string | null { return this.activeCount > 0 ? this.texts.call('getActiveMessage', this.getActiveMessage, [this.activeCount], 'activeCount is above 0') : null; }
  protected setOpen(open: boolean): void { if (this.open === open) return; this.open = open; this.openChange.emit(open); }
  protected submit(event: Event): void {
    if (!this.applied.observed || event.defaultPrevented) return;
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    closeFilterPanel(form, () => this.setOpen(false));
    this.applied.emit(data);
  }
}

/** A native disclosure around the controls of one filter: a group that `label` names, unless an aria-label or
 * aria-labelledby on the host does. It opens when the browser reports an invalid control inside it. */
@Component({selector: 'hw-filter-group', exportAs: 'hwFilterGroup', standalone: true, host: forwardedAriaHost, template: `<details class="hw-filter-group" [attr.aria-label]="ariaLabel || null" [attr.aria-labelledby]="ariaLabelledby || (hasText(ariaLabel) || !hasText(label) ? null : labelId)" [attr.aria-describedby]="ariaDescribedby || null" [attr.open]="open ? '' : null" (toggle)="toggled($event)"><summary #summary class="hw-filter-group-summary" [id]="labelId">{{ texts.need('label', label) }}</summary><div class="hw-filter-group-content"><ng-content /></div></details>`})
export class HwFilterGroupComponent {
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  /** Text of the summary. */
  @Input({required: true}) label = '';
  /** Open unless set to false. */
  @Input({transform: booleanAttribute}) open = true;
  @Output() readonly openChange = new EventEmitter<boolean>();
  protected readonly texts = new HwTexts('hw-filter-group');
  protected readonly hasText = hasText;
  protected readonly labelId = `${injectId('hw-filter-group')}-label`;
  private readonly changeDetector = inject(ChangeDetectorRef);
  constructor() { onInvalidInside(() => { if (!this.open) { this.setOpen(true); this.changeDetector.detectChanges(); } }); }
  @ViewChild('summary') private summary?: ElementRef<HTMLElement>;
  /** Moves the focus to the summary. */
  focus(options?: FocusOptions): void { this.summary?.nativeElement.focus(options); }
  protected toggled(event: Event): void { this.setOpen((event.currentTarget as HTMLDetailsElement).open); }
  private setOpen(open: boolean): void { if (this.open === open) return; this.open = open; this.openChange.emit(open); }
}

export type HwAppliedFilterItem = AppliedFilterItem;
/** The filters in use, as chips. The host is the group, and is hidden and unnamed while there are no items. The application
 * removes the item. When that removes the button that had focus, focus goes to the next chip, else the previous one, else
 * the toggle of the nearest hw-filter-panel while it is displayed, else the first control of that panel. */
@Component({selector: 'hw-applied-filters', exportAs: 'hwAppliedFilters', standalone: true, imports: [HwIconComponent], host: {'[class.hw-applied-filters]': 'items.length > 0'}, template: `@if (items.length) {<ul role="list">@for (item of items; track item.id) {<li><span class="hw-chip" data-tone="neutral">{{ item.label }}@if (hasRemoveListener()) {<button type="button" [attr.aria-label]="texts.call('getRemoveLabel', getRemoveLabel, [item], 'a remove listener is bound')" (click)="requestRemoval(item.id)"><hw-icon name="cancel-01" size="md" /></button>}</span></li>}</ul>}`})
export class HwAppliedFiltersComponent<Item extends HwAppliedFilterItem = HwAppliedFilterItem> {
  /** Name of the group. Required unless aria-label or aria-labelledby is written on the host. */
  @Input() label = '';
  @Input({required: true}) items: readonly Item[] = [];
  /** Accessible name of the remove button of a chip, which is rendered while a (removed) listener is bound. Required then. */
  @Input() getRemoveLabel?: string | ((item: Item) => string);
  protected readonly hasRemoveListener = signal(false);
  /** The id of the item to remove. */
  @Output() readonly removed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasRemoveListener.set(observed));
  protected readonly texts = new HwTexts('hw-applied-filters');
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly role = injectHostAttribute('role'); private readonly name = injectHostAttribute('aria-label');
  private ownName: string | null = null;
  private pending?: { id: string; focus: () => void };
  // An aria-label or aria-labelledby the application writes on the host names the group before `label` does. The label
  // of this component is not such a name: it is on the host since the last pass, or since the server render.
  ngDoCheck(): void {
    const shown = this.items.length > 0, current = this.host.getAttribute('aria-label');
    const named = current === this.ownName || current === this.label ? hasText(this.host.getAttribute('aria-labelledby')) : hostHasName(this.host);
    this.ownName = shown && !named ? this.texts.need('label', this.label) : null;
    this.role.set(shown ? 'group' : null); this.name.set(this.ownName);
  }
  protected requestRemoval(id: string): void { this.pending = { id, focus: prepareAppliedFilterFocus(this.host) }; this.removed.emit(id); }
  ngAfterViewChecked(): void {
    const removal = this.pending;
    if (removal && !this.items.some(item => item.id === removal.id)) { this.pending = undefined; removal.focus(); }
  }
  // The application may remove the whole list with its last item: the node is detached once the destroy hooks have run.
  ngOnDestroy(): void { const removal = this.pending; if (removal) queueMicrotask(removal.focus); }
}
