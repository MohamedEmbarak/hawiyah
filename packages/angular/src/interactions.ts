import { booleanAttribute, ChangeDetectorRef, Component, Directive, ElementRef, EventEmitter, forwardRef, HostListener, inject, Input, Output, signal, TemplateRef, ViewChild, type SimpleChanges } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getDirection, type Direction, type HeadingLevel, type Option } from '@hawiyah/core';
import { createTypeahead, focusClickedTrigger, getNextEnabledIndex, isTypeaheadKey, keepPanelInView, normalizeHeadingLevel, observeReadonlyChoice, prepareToastDismissFocus, restoreFocus } from '@hawiyah/core/internal';
import { HwExpandedValueControl } from './advanced-controls';
import { controlAria, fieldEnd, groupFocus } from './field-templates';
import { HwDialogComponent } from './overlays';
import { HwButtonDirective } from './presentation';
import { dialogTemplate } from './dialog-template';
import { headingTemplate } from './heading-template';
import { forwardedAriaHost } from './host-attributes';
import { HwObservedEmitter, injectIsBrowser, setConstraintValidity } from './platform';
import { injectId } from './ids';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

@Component({selector: 'hw-toggle-group', standalone: true, providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwToggleGroupComponent), multi: true}], template: `<fieldset #group class="hw-toggle-group" [disabled]="disabled" [attr.data-hw-readonly]="readOnly || null" [attr.data-variant]="variant" ${controlAria} ${groupFocus}>@if (label) {<legend class="hw-label" [class.hw-sr-only]="labelHidden">{{ label }}@if (required) {<span class="hw-required-marker" aria-hidden="true"> *</span>}</legend>}@if (multiple) {<input type="hidden" disabled [attr.form]="form">@if (required) {<input #constraint type="checkbox" class="hw-sr-only" tabindex="-1" aria-hidden="true" [attr.form]="form" (focus)="focusOption()">}}@for (option of options; track option.value) {@if (multiple) {<button type="button" class="hw-button" data-variant="secondary" data-size="md" [disabled]="disabled || option.disabled" [attr.aria-disabled]="readOnly || null" [attr.aria-pressed]="selected(option.value)" (click)="toggle(option)" (blur)="touch()">{{ option.label }}</button>} @else {<label><input type="radio" [name]="name || controlId" [attr.form]="form" [value]="option.value" [checked]="selected(option.value)" [readOnly]="readOnly" [disabled]="disabled || option.disabled" [attr.aria-disabled]="readOnly || null" [required]="required" (change)="toggle(option)" (blur)="touch()">{{ option.label }}</label>}}${fieldEnd}@if (multiple) {@for (selected of submittedValues; track selected) {<input type="hidden" [name]="name" [attr.form]="form" [value]="selected" [disabled]="disabled">}}</fieldset>`})
export class HwToggleGroupComponent extends HwExpandedValueControl<string | string[], string | readonly string[]> {
  /** Name of the group, rendered as its legend. Required unless aria-label or aria-labelledby names the group. */ @Input() override label = ''; protected readonly texts = new HwTexts('hw-toggle-group');
  override ngDoCheck() { super.ngDoCheck(); if (!this.named) this.texts.need('label', this.label); }
  /** Hides the legend visually; it stays the accessible name of the group. For a toolbar whose option texts show the purpose. */ @Input({transform: booleanAttribute}) labelHidden = false;
  override value: string | readonly string[] = ''; @Input({required: true}) options: readonly Option[] = []; @Input({transform: booleanAttribute}) multiple = false; @Input() variant: 'segmented' | 'outline' = 'segmented'; protected emptyValue() { return this.multiple ? [] : ''; }
  private get selectedValues(): readonly string[] { const { value } = this; return typeof value === 'string' ? value ? [value] : [] : value ?? []; }
  @ViewChild('group') private group?: ElementRef<HTMLFieldSetElement>;
  private guarded: HTMLInputElement[]=[]; private guards: ReturnType<typeof observeReadonlyChoice>[]=[];
  private readonly browser = injectIsBrowser();
  /** Custom validity message while a required multiple group has no option. Required when multiple and required are set. */
  @Input() requiredMessage = '';
  // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
  @ViewChild('constraint') private constraint?: ElementRef<HTMLInputElement>;
  private get constrained() { return this.multiple && this.required && !this.disabled && !this.submittedValues.length; }
  private constrain() { if (this.constrained) this.texts.need('requiredMessage', this.requiredMessage, 'multiple and required are set'); setConstraintValidity(this.constraint?.nativeElement, this.constrained, this.requiredMessage); }
  private validity() { this.constrain(); if (this.multiple && this.submissionInvalid && !this.constrained) this.submissionInvalid = false; }
  protected focusOption() { this.group?.nativeElement.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }
  ngOnChanges() { this.validity(); }
  override writeValue(value: string | readonly string[] | null) { super.writeValue(value); this.validity(); }
  override setDisabledState(value: boolean) { super.setDisabledState(value); this.validity(); }
  protected override afterReset() { this.validity(); }
  ngAfterViewChecked() { if (!this.browser) return; this.constrain(); const inputs=Array.from(this.group?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? []); if(inputs.length!==this.guarded.length || inputs.some((input,index)=>input!==this.guarded[index])) {this.guards.forEach(guard=>guard.destroy());this.guarded=inputs;this.guards=inputs.map(observeReadonlyChoice);} else this.guards.forEach(guard=>guard.refresh()); }
  ngOnDestroy(){this.guards.forEach(guard=>guard.destroy());}
  // The empty value of a multiple group is [] and never '': a reset then reports an array, and an untouched group reports nothing.
  override ngOnInit() { if (this.multiple && !Array.isArray(this.value)) this.value = this.selectedValues; super.ngOnInit(); }
  protected override syncDom() { this.group?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => { radio.checked = this.selected(radio.value); }); }
  protected get submittedValues(){return this.selectedValues.filter(value=>this.options.some(option=>option.value===value && !option.disabled));}
  protected selected(value: string) { return this.selectedValues.includes(value); }
  protected toggle(option: Option) { if (option.disabled) return; this.update(this.multiple ? this.selected(option.value) ? this.selectedValues.filter(value => value !== option.value) : [...this.selectedValues, option.value] : option.value); this.validity(); }
}

@Component({selector: 'hw-popover', standalone: true, template: `<div class="hw-popover" [attr.data-align]="align"><ng-content select="[hwPopoverTrigger]" />@if (!ownTrigger) {<button #trigger class="hw-button" type="button" [attr.data-variant]="triggerVariant" [disabled]="disabled" [attr.aria-expanded]="open" [attr.aria-controls]="panelId" (click)="press()">{{ texts.need('triggerLabel', triggerLabel, 'no hwPopoverTrigger is given') }}</button>}<div #panel class="hw-popover-panel" role="region" [id]="panelId" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [hidden]="!open"><ng-content /></div></div>`})
export class HwPopoverComponent extends HwNamedRoot {
  /** Id of the panel. Named panelId so that no id attribute is left on the wrapper element. */
  @Input() panelId = injectId('hw-popover');
  /** Visible text of the packaged trigger button. Required unless the application's own button has the trigger directive. */
  @Input() triggerLabel = '';
  /** Look of the packaged trigger button. A disclosure trigger is rarely the primary action of a view. */
  @Input() triggerVariant: HwButtonDirective['variant'] = 'secondary';
  /** The edge of the trigger that the panel lines up with. */
  @Input() align: 'start' | 'end' = 'start';
  /** The application's own button, which registers itself; the packaged one is rendered only without it. */
  protected ownTrigger?: HTMLElement;
  /** @internal Called by the trigger directives. */
  useTrigger(trigger: HTMLElement) { this.ownTrigger = trigger; this.changeDetector.markForCheck(); }
  /** @internal A trigger that has already replaced the destroyed one stays. */
  dropTrigger(trigger: HTMLElement) { if (this.ownTrigger !== trigger) return; this.ownTrigger = undefined; this.changeDetector.markForCheck(); }
  protected readonly texts = new HwTexts('hw-popover');
  @Input({transform: booleanAttribute}) disabled = false; @Input({transform: booleanAttribute}) open = false; @Output() readonly openChange = new EventEmitter<boolean>(); @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>; @ViewChild('panel') protected panel?: ElementRef<HTMLElement>;
  protected readonly host: ElementRef<HTMLElement> = inject(ElementRef); protected readonly changeDetector = inject(ChangeDetectorRef);
  protected readonly browser = injectIsBrowser();
  protected get opener(): HTMLElement | undefined { return this.ownTrigger ?? this.trigger?.nativeElement; }
  private placed = ''; private release?: () => void;
  /** Shifts the panel back inside the viewport once it is rendered open; the shift goes when it closes. */
  protected place() { const next = this.open ? this.align : ''; if (!this.browser || next === this.placed) return; this.release?.(); this.placed = next; this.release = next && this.panel ? keepPanelInView(this.panel.nativeElement) : undefined; }
  ngAfterViewChecked() { this.place(); if (this.closedByBinding) { this.closedByBinding = false; if (this.holdsFocus) restoreFocus(this.opener); } }
  ngOnDestroy() { this.release?.(); }
  /** The open state the component itself last produced; a different bound value was written by the application. */
  private settled = false;
  /** True during ngOnChanges when the application, not the reader, opened the popup. */
  protected openedByBinding = false;
  /** True until the render, when the application closed the popup. */
  private closedByBinding = false;
  ngOnChanges(changes: SimpleChanges) {
    this.openedByBinding = Boolean(changes['open']) && this.open && !this.settled; this.closedByBinding = Boolean(changes['open']) && !this.open && this.settled; this.settled = this.open;
    // Closed by `disabled`. The report follows this change detection, in which the application may have shown the state already.
    if (this.disabled && this.open) { this.open = this.settled = false; queueMicrotask(() => this.openChange.emit(false)); }
  }
  toggle() { if (this.open) this.close(); else this.show(); }
  /** @internal The click of the trigger. */
  press() { focusClickedTrigger(this.opener); this.toggle(); }
  show() { if (this.disabled || this.open) return; this.open = this.settled = true; this.changeDetector.markForCheck(); this.openChange.emit(true); }
  private get holdsFocus() { return Boolean(this.panel?.nativeElement.contains(this.host.nativeElement.ownerDocument.activeElement)); }
  /** Focus that is inside the panel returns to the trigger; `restore` true or false decides it instead. */
  close(restore = this.holdsFocus) { if (!this.open) return; this.open = this.settled = false; this.changeDetector.markForCheck(); if (restore) restoreFocus(this.opener); this.openChange.emit(false); }
  @HostListener('document:pointerdown', ['$event']) protected outside(event: Event) { if (!this.host.nativeElement.contains(event.target as Node)) this.close(false); }
  /** Focus moved to an element outside trigger and panel: the popup closes and focus stays where it went. Focus that goes nowhere closes nothing. */
  @HostListener('focusout', ['$event']) protected left(event: FocusEvent) { const next = event.relatedTarget as Node | null; if (next && !this.host.nativeElement.contains(next)) this.close(false); }
  @HostListener('document:keydown.escape', ['$event']) protected escape(event: Event) { if (this.open && !event.defaultPrevented && this.host.nativeElement.contains(event.target as Node) && !this.nestedOpen(event.target as Element)) { event.preventDefault(); event.stopPropagation(); this.close(true); } }
  /** An open popover or menu between the target and this host takes the Escape first: one level closes per key. */
  private nestedOpen(target: Element) {
    for (let node = target.parentElement?.closest('hw-popover, hw-menu'); node && node !== this.host.nativeElement; node = node.parentElement?.closest('hw-popover, hw-menu')) if (node.querySelector(':scope > div > .hw-popover-panel:not([hidden]), :scope > div > .hw-menu-content:not([hidden])')) return true;
    return false;
  }
}

/** `value` is what (action) reports; an item with `href` is a link that also navigates. */
export interface HwMenuItem { value: string; label: string; disabled?: boolean; href?: string; }
@Component({selector: 'hw-menu', standalone: true, template: `<div class="hw-menu" [attr.data-align]="align"><ng-content select="[hwMenuTrigger]" />@if (!ownTrigger) {<button #trigger type="button" class="hw-button" [attr.data-variant]="triggerVariant" aria-haspopup="menu" [disabled]="disabled" [attr.aria-expanded]="open" [attr.aria-controls]="panelId" (click)="press()" (keydown)="triggerKey($event)">{{ texts.need('triggerLabel', triggerLabel, 'no hwMenuTrigger is given') }}</button>}<div #panel class="hw-menu-content" role="menu" [id]="panelId" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [hidden]="!open" (keydown)="keydown($event)">@for (item of items; track item.value; let index = $index) {@if (item.href) {<a class="hw-menu-item" role="menuitem" [attr.href]="item.disabled ? null : item.href" [attr.aria-disabled]="item.disabled || null" [tabIndex]="index === active ? 0 : -1" (focus)="active = index" (click)="choose(item, $event)">{{ item.label }}</a>} @else {<button type="button" role="menuitem" class="hw-menu-item" [disabled]="item.disabled" [tabIndex]="index === active ? 0 : -1" (focus)="active = index" (click)="choose(item, $event)">{{ item.label }}</button>}}</div></div>`})
export class HwMenuComponent extends HwPopoverComponent {
  @Input() items: readonly HwMenuItem[] = []; @Output() readonly action = new EventEmitter<string>(); protected active = -1;
  protected override readonly texts = new HwTexts('hw-menu');
  private readonly typeahead = createTypeahead();
  private pendingFocus = false;
  /** Opened by the application: the first enabled item is the active one, and takes focus after the render unless the menu started open. */
  override ngOnChanges(changes: SimpleChanges) {
    super.ngOnChanges(changes); if (!this.open) this.typeahead.reset();
    if (this.openedByBinding && this.open) { this.active = getNextEnabledIndex(-1, 'Home', this.items, 'ltr', 'vertical'); this.pendingFocus = this.browser && !changes['open']!.firstChange; }
  }
  override ngAfterViewChecked() { super.ngAfterViewChecked(); if (!this.pendingFocus) return; this.pendingFocus = false; if (this.open) this.panel?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[this.active]?.focus(); }
  override ngOnDestroy() { super.ngOnDestroy(); this.typeahead.reset(); }
  override close(restore?: boolean) { this.typeahead.reset(); super.close(restore); }
  override show() { if (this.disabled) return; super.show(); this.active = getNextEnabledIndex(-1, 'Home', this.items, 'ltr', 'vertical'); this.focusActive(); }
  private focusActive() { this.changeDetector.detectChanges(); this.place(); this.panel?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[this.active]?.focus(); }
  /** @internal Called by the trigger directive. */ triggerKey(event: KeyboardEvent) { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); this.show(); if (event.key === 'ArrowUp') { this.active = getNextEnabledIndex(-1, 'End', this.items, 'ltr', 'vertical'); this.focusActive(); } } }
  protected keydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); this.active = getNextEnabledIndex(this.active, event.key, this.items, 'ltr', 'vertical'); this.focusActive(); }
    else if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); this.close(true); }
    else if (event.key === 'Tab') this.close(false);
    // A link item is activated by Space as a button item is; Enter activates both natively.
    else if (event.key === ' ' && (event.target as Element).matches('a[role="menuitem"]')) { event.preventDefault(); (event.target as HTMLElement).click(); }
    else if (!event.isComposing && isTypeaheadKey(event)) { const next = this.typeahead.next(event.key, this.items.map(item => item.label), this.active, index => Boolean(this.items[index]?.disabled)); if (next >= 0) { event.preventDefault(); this.active = next; this.focusActive(); } }
  }
  /** A disabled link item does not navigate; an enabled one reports its value, closes the menu and then navigates natively.
   * The trigger takes focus before the action, so a dialog the action opens returns focus to it; an action that moves focus elsewhere wins. */
  protected choose(item: HwMenuItem, event?: Event) { if (this.disabled || item.disabled) { event?.preventDefault(); return; } restoreFocus(this.opener); this.action.emit(item.value); this.close(); }
}

/** What both trigger directives share: the disabled state, written last because hwButton writes the same attribute. */
@Directive()
export abstract class HwTriggerDirective {
  protected abstract readonly popup: HwPopoverComponent;
  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly button = inject(HwButtonDirective, {self: true, optional: true});
  /** The button's own disabled state, beside the one of the popup; `[attr.disabled]` on it is not supported. */
  @Input({transform: booleanAttribute}) disabled = false;
  ngAfterViewChecked() { const disabled = this.popup.disabled || this.disabled || !!this.button?.loading; if (this.element.hasAttribute('disabled') !== disabled) { if (disabled) this.element.setAttribute('disabled', ''); else this.element.removeAttribute('disabled'); } }
  ngOnDestroy() { this.popup.dropTrigger(this.element); }
}
/** Marks the application's own button, a direct child of hw-popover, as its trigger: it gets aria-expanded, aria-controls
 * and the disabled state, toggles the panel and takes focus back. The packaged button is then not rendered. */
@Directive({selector: 'button[hwPopoverTrigger]', standalone: true, host: {'[attr.aria-expanded]': 'popup.open', '[attr.aria-controls]': 'popup.panelId', '(click)': 'popup.press()'}})
export class HwPopoverTriggerDirective extends HwTriggerDirective {
  protected readonly popup = inject(HwPopoverComponent);
  constructor() { super(); this.popup.useTrigger(this.element); }
}
/** The same for hw-menu: also aria-haspopup, and ArrowDown and ArrowUp open the menu. */
@Directive({selector: 'button[hwMenuTrigger]', standalone: true, host: {'aria-haspopup': 'menu', '[attr.aria-expanded]': 'popup.open', '[attr.aria-controls]': 'popup.panelId', '(click)': 'popup.press()', '(keydown)': 'popup.triggerKey($event)'}})
export class HwMenuTriggerDirective extends HwTriggerDirective {
  protected readonly popup = inject(HwMenuComponent);
  constructor() { super(); this.popup.useTrigger(this.element); }
}

@Component({selector: 'hw-drawer', standalone: true, host: {...forwardedAriaHost, '[attr.title]': 'null'}, template: dialogTemplate('hwDrawerFooter', true)})
export class HwDrawerComponent extends HwDialogComponent { @Input() side: 'start' | 'end' | 'bottom' = 'end'; protected override readonly texts = new HwTexts('hw-drawer'); }

export interface HwToastMessage { id: string; title?: string; message: string; tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; urgent?: boolean; dismissible?: boolean; }
@Component({selector: 'hw-toast-region', standalone: true, template: `
  <section #region class="hw-toast-region" tabindex="-1" [attr.data-variant]="variant" [attr.data-position]="position || null" [attr.aria-label]="texts.need('label', label)">
    @for (group of groups; track group) {
      <div [attr.role]="group === 'polite' ? 'status' : 'alert'" [attr.aria-live]="group" [attr.data-hw-live]="group" aria-relevant="additions text">
        @for (toast of group === 'polite' ? polite : urgent; track toast.id) {
          <article class="hw-toast" [attr.data-hw-toast]="toast.id" [attr.data-tone]="toast.tone || 'info'">
            @if (variant === 'banner') {<span class="hw-toast-icon" aria-hidden="true"></span>}
            <div class="hw-toast-content">@if (toast.title) {<strong>{{toast.title}}</strong>}<p>{{toast.message}}</p></div>
            @if (toast.dismissible !== false && hasDismissListener()) {
              <button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-hw-dismiss [attr.aria-label]="texts.call('getDismissLabel', getDismissLabel, [toast], 'a message can be dismissed')" (click)="requestDismiss(toast, $event)"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>
            }
          </article>
        }
      </div>
    }
  </section>`})
export class HwToastRegionComponent {
  @Input() variant: 'default' | 'inline' | 'banner' = 'default';
  @Input() position?: 'inline' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
  @Input({required: true}) label = '';
  @Input() messages: readonly HwToastMessage[] = [];
  /** Accessible name of a toast's dismiss button. Required when (dismissed) is handled and a message is dismissible. */
  @Input() getDismissLabel?: (message: HwToastMessage) => string;
  protected readonly texts = new HwTexts('hw-toast-region');
  protected readonly hasDismissListener = signal(false);
  @Output() readonly dismissed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasDismissListener.set(observed));
  @ViewChild('region') private region?: ElementRef<HTMLElement>;
  protected readonly groups = ['polite', 'assertive'] as const;
  private pending?: () => void;
  protected get polite() { return this.messages.filter(message => !message.urgent); }
  protected get urgent() { return this.messages.filter(message => message.urgent); }
  protected requestDismiss(toast: HwToastMessage, event: Event) {
    if (toast.dismissible === false || !this.dismissed.observed) return;
    const notice = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-hw-toast]');
    if (notice && this.region) this.pending = prepareToastDismissFocus(this.region.nativeElement, notice);
    this.dismissed.emit(toast.id);
  }
  ngAfterViewChecked() { this.pending?.(); this.pending = undefined; }
}

@Component({selector: 'hw-collapsible', standalone: true, template: `<details class="hw-collapsible" [open]="open" (toggle)="toggled($event)"><summary class="hw-collapsible-trigger" [attr.aria-disabled]="disabled || null" (click)="guard($event)">{{ label }}</summary><div class="hw-collapsible-content"><ng-content /></div></details>`})
export class HwCollapsibleComponent {
  @Input({required: true}) label = ''; @Input({transform: booleanAttribute}) open = false; @Output() readonly openChange = new EventEmitter<boolean>();
  /** The summary stays in the tab order and keeps its name; the reader cannot open or close it, the application still can. */
  @Input({transform: booleanAttribute}) disabled = false;
  protected guard(event: Event) { if (this.disabled) event.preventDefault(); }
  protected toggled(event: Event) { const details = event.target as HTMLDetailsElement; if (this.disabled) { details.open = this.open; return; } const open = details.open; if (this.open !== open) { this.open = open; this.openChange.emit(open); } }
}

export interface HwTreeNode { id: string; label: string; disabled?: boolean; children?: readonly HwTreeNode[]; }
interface HwVisibleTreeNode { node: HwTreeNode; level: number; parent?: string; position: number; total: number; disabled?: boolean; }
@Component({selector: 'hw-tree-view', standalone: true, providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwTreeViewComponent), multi: true}], template: `<ul class="hw-tree-view" role="tree" [attr.aria-label]="ariaLabel || (named ? label || null : texts.need('label', label))" [attr.aria-labelledby]="labelledBy" [attr.aria-disabled]="disabled" [attr.aria-describedby]="descriptionIds" [attr.aria-invalid]="invalid" [attr.dir]="dir || null" ${groupFocus}>@for (entry of visible; track entry.node.id) {<li role="treeitem" class="hw-tree-item" [attr.data-node]="entry.node.id" [attr.aria-level]="entry.level" [attr.aria-posinset]="entry.position" [attr.aria-setsize]="entry.total" [attr.aria-expanded]="entry.node.children?.length ? isExpanded(entry.node.id) : null" [attr.aria-selected]="value === entry.node.id" [attr.aria-disabled]="disabled || entry.node.disabled || null" [attr.aria-labelledby]="labelId(entry.node)" [style.--hw-tree-depth]="entry.level - 1" [tabIndex]="!disabled && !entry.node.disabled && focusId === entry.node.id ? 0 : -1" (focus)="focused = entry.node.id" (click)="select(entry.node)" (keydown)="keydown($event, entry)" (blur)="touch()">@if (entry.node.children?.length) {<button type="button" class="hw-tree-toggle" tabindex="-1" [disabled]="disabled || entry.node.disabled" [attr.aria-label]="isExpanded(entry.node.id) ? texts.call('getCollapseLabel', getCollapseLabel, [entry.node]) : texts.call('getExpandLabel', getExpandLabel, [entry.node])" (click)="$event.stopPropagation(); toggleNode(entry.node)"><span class="hw-icon" data-size="sm" aria-hidden="true" [attr.data-icon]="isExpanded(entry.node.id) ? 'minus-sign' : 'add-01'"></span></button>}<span [id]="labelId(entry.node)">{{ entry.node.label }}</span></li>}</ul><input type="hidden" [name]="name" [attr.form]="form" [value]="value" [disabled]="disabled">${fieldEnd}`})
export class HwTreeViewComponent extends HwExpandedValueControl<string> {
  /** Accessible name of the tree. Required unless aria-label, aria-labelledby or a surrounding hw-field names it. */ @Input() override label = ''; protected readonly texts = new HwTexts('hw-tree-view');
  /** Accessible names of the button that expands, and collapses, a branch. The button is for pointer and screen-reader activation and is not a tab stop. */
  @Input({required: true}) getExpandLabel!: (node: HwTreeNode) => string; @Input({required: true}) getCollapseLabel!: (node: HwTreeNode) => string;
  override value = ''; protected emptyValue() { return ''; } @Input() items: readonly HwTreeNode[] = []; @Input() expanded: readonly string[] = []; @Input() dir?: Direction; @Output() readonly expandedChange = new EventEmitter<string[]>(); private readonly host: ElementRef<HTMLElement> = inject(ElementRef); protected focused = '';
  private readonly typeahead = createTypeahead();
  ngOnDestroy() { this.typeahead.reset(); }
  /** The label element of a node names its tree item, so the name of the toggle button is not part of it. */
  protected labelId(node: HwTreeNode): string { return this.controlId + '-' + encodeURIComponent(node.id); }
  /** After a native reset the tab stop returns to the selected node; expanded branches stay as they are. */
  protected override afterReset() { this.focused = ''; }
  protected get visible(): HwVisibleTreeNode[] { const entries: HwVisibleTreeNode[] = []; const visit = (nodes: readonly HwTreeNode[], level: number, parent?: string) => nodes.forEach((node, index) => { entries.push({node, level, parent, position: index + 1, total: nodes.length, disabled: node.disabled}); if (node.children && this.isExpanded(node.id)) visit(node.children, level + 1, node.id); }); visit(this.items, 1); return entries; }
  protected get focusId() { const entries = this.visible; return entries.find(entry => entry.node.id === this.focused && !entry.node.disabled)?.node.id ?? entries.find(entry => entry.node.id === this.value && !entry.node.disabled)?.node.id ?? entries.find(entry => !entry.node.disabled)?.node.id ?? ''; }
  protected isExpanded(id: string) { return this.expanded.includes(id); }
  protected toggleNode(node: HwTreeNode) { if (this.disabled || node.disabled || !node.children?.length) return; const next = this.isExpanded(node.id) ? this.expanded.filter(id => id !== node.id) : [...this.expanded, node.id]; this.expanded = next; this.expandedChange.emit(next); this.focus(node.id); }
  protected select(node: HwTreeNode) { if (!this.disabled && !node.disabled) { this.focused = node.id; this.update(node.id); } }
  private focus(id: string) { this.focused = id; this.changeDetector.detectChanges(); Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="treeitem"]')).find(element => element.dataset['node'] === id)?.focus(); }
  protected keydown(event: KeyboardEvent, entry: HwVisibleTreeNode) {
    if (this.disabled || entry.node.disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const entries = this.visible; const index = entries.findIndex(item => item.node.id === entry.node.id); const rtl = (this.dir ?? getDirection(this.host.nativeElement)) === 'rtl';
    if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = getNextEnabledIndex(index, event.key, entries, 'ltr', 'vertical', false); if (entries[next]) this.focus(entries[next]!.node.id); }
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { event.preventDefault(); if (entry.node.children?.length) { if (!this.isExpanded(entry.node.id)) this.toggleNode(entry.node); else { const child = entries.slice(index + 1).find(item => item.parent === entry.node.id && !item.node.disabled); if (child) this.focus(child.node.id); } } }
    else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) { event.preventDefault(); if (this.isExpanded(entry.node.id)) this.toggleNode(entry.node); else if (entry.parent) { const parent = entries.find(item => item.node.id === entry.parent); if (parent && !parent.node.disabled) this.focus(parent.node.id); } }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.select(entry.node); }
    // Type-ahead searches the visible nodes; an unmatched key keeps its default action.
    else if (!event.isComposing && isTypeaheadKey(event)) { const next = this.typeahead.next(event.key, entries.map(item => item.node.label), index, i => Boolean(entries[i]!.node.disabled)); if (next >= 0) { event.preventDefault(); this.focus(entries[next]!.node.id); } }
  }
}

export interface HwCarouselSlide { id?: string; title?: string; content?: string; src?: string; alt?: string; }
@Component({selector: 'hw-carousel', standalone: true, imports: [NgTemplateOutlet], template: `
  <section class="hw-carousel" data-hw-carousel-ready [style.--hw-carousel-index]="indexValue" role="region" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.aria-roledescription]="carouselDescription || null">
    <div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track">
      @for (slide of slides; track slide.id || $index; let index = $index) {
        <div class="hw-carousel-slide" role="group" [attr.aria-roledescription]="slideDescription || null" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [hidden]="index !== indexValue" [inert]="index !== indexValue" [attr.aria-hidden]="index !== indexValue ? 'true' : null">
          @if (slideTemplate) {<ng-container [ngTemplateOutlet]="slideTemplate" [ngTemplateOutletContext]="{$implicit: slide, index: index}" />} @else {
            @if (slide.src) {<img [src]="slide.src" [alt]="slide.alt || ''">}@if (slide.title) {${headingTemplate('titleLevel', '{{ slide.title }}', ' class="hw-carousel-slide-title"')}}@if (slide.content) {<p>{{ slide.content }}</p>}
          }
        </div>
      }
    </div>@if (!slides.length) {<p class="hw-carousel-empty">{{ texts.need('emptyLabel', emptyLabel) }}</p>}</div>
    <div class="hw-carousel-controls">
      @if (showIndicators && slides.length) {<div class="hw-carousel-pagination" role="group" [attr.aria-label]="texts.need('indicatorsLabel', indicatorsLabel, 'showIndicators is on')">@for (slide of slides; track slide.id || $index; let index = $index) {<button class="hw-carousel-dot" type="button" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [attr.aria-current]="index === indexValue ? 'true' : null" (click)="select(index)"></button>}</div>}
      <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" type="button" data-hw-previous [attr.aria-label]="texts.need('previousLabel', previousLabel)" [disabled]="slides.length < 2" [attr.aria-disabled]="slides.length > 1 && !loop && indexValue === 0 ? 'true' : null" (click)="move(-1)"></button><button class="hw-button hw-carousel-arrow" type="button" data-hw-next [attr.aria-label]="texts.need('nextLabel', nextLabel)" [disabled]="slides.length < 2" [attr.aria-disabled]="slides.length > 1 && !loop && indexValue === slides.length - 1 ? 'true' : null" (click)="move(1)"></button></div>
      <span class="hw-carousel-status hw-sr-only" role="status" aria-live="polite">{{ slides.length ? texts.call('getSlideLabel', getSlideLabel, [indexValue + 1, slides.length]) : texts.need('emptyLabel', emptyLabel) }}</span>
    </div>
  </section>`})
export class HwCarouselComponent extends HwNamedRoot {
  @Input() slides: readonly HwCarouselSlide[] = [];
  @Input() slideTemplate?: TemplateRef<{$implicit: HwCarouselSlide; index: number}>;
  @Input() index = 0;
  /** Level of the slide titles, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  @Input({transform: booleanAttribute}) loop = false;
  @Input({transform: booleanAttribute}) showIndicators = true;
  /** Accessible name of the indicator group. Required unless showIndicators is off. */
  @Input() indicatorsLabel = '';
  @Input({required: true}) previousLabel = '';
  @Input({required: true}) nextLabel = '';
  /** Status text when there are no slides. */
  @Input({required: true}) emptyLabel = '';
  /** Optional aria-roledescription of the root; the attribute is omitted without it. */
  @Input() carouselDescription = '';
  /** Optional aria-roledescription of each slide; the attribute is omitted without it. */
  @Input() slideDescription = '';
  /** Accessible name of a slide and of its indicator, and the live status text; position is one-based. */
  @Input({required: true}) getSlideLabel!: (position: number, total: number) => string;
  protected readonly texts = new HwTexts('hw-carousel');
  @Output() readonly indexChange = new EventEmitter<number>();
  protected get indexValue() { return Math.max(0, Math.min(this.slides.length - 1, Number.isFinite(this.index) ? Math.floor(this.index) : 0)); }
  protected select(requested: number) {
    const total = this.slides.length;
    if (!total || !Number.isFinite(requested)) return;
    const rounded = Math.floor(requested);
    const next = this.loop ? ((rounded % total) + total) % total : Math.max(0, Math.min(total - 1, rounded));
    if (next === this.indexValue) return;
    this.index = next; this.indexChange.emit(next);
  }
  protected move(amount: number) { this.select(this.indexValue + amount); }
}
