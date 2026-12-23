import { afterNextRender, booleanAttribute, Component, Directive, ElementRef, EventEmitter, HostListener, Input, Output, QueryList, TemplateRef, ViewChildren, inject } from '@angular/core';
import type { AfterViewChecked, AfterViewInit, OnChanges, OnDestroy } from '@angular/core';
import { createAccordionMotion, normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { AccordionMotion } from '@hawiyah/core/internal';
import type { HeadingLevelOption } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { headingTemplate } from './heading-template';
import { injectIsBrowser } from './platform';
import { injectId } from './ids';
import { forwardedAriaHost } from './host-attributes';

/** `value` keys the item and is what `expanded` lists; `title` is plain text also when a title template displays the item.
 * `open` is the initial state, read only while `expanded` is not given. The reader can reach the title of a `disabled` item
 * but not open or close it; the application still can. */
export interface HwAccordionItem { value: string; title: string; content?: string; open?: boolean; disabled?: boolean }
/** Moves the content of a details element. `aria-disabled="true"` on its summary makes it unavailable to the reader. */
@Directive({selector: 'details[hwAccordionOpen]', exportAs: 'hwAccordionOpen', standalone: true, host: { '[attr.open]': 'initialOpen ? "" : null' }})
export class HwAccordionMotionDirective implements AfterViewChecked, AfterViewInit, OnChanges, OnDestroy {
  private readonly element = inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;
  private readonly browser = injectIsBrowser();
  /** The reader, or a link to what is inside, may have opened the element of the server before this script ran. */
  private readonly opened = this.browser && this.element.open;
  constructor() { if (this.opened) afterNextRender(() => { if (!this.desired) { this.element.open = true; this.motion?.nativeToggle(); } }); }
  private motion?: AccordionMotion;
  /** Read from the markup, which an application may write itself. */
  private readonly disabled = () => this.element.querySelector(':scope > summary')?.getAttribute('aria-disabled') === 'true';
  private wasDisabled = false;
  private localOpen = false;
  protected initialOpen = false;
  @Input() hwAccordionOpen: boolean | undefined;
  @Input() hwAccordionGroup: string | undefined;
  @Output() readonly hwAccordionOpenChange = new EventEmitter<boolean>();
  private get desired() { return this.localOpen; }
  private change = (open: boolean) => {
    // Reported before the motion, which closes the open item of the group: the opened item comes first.
    this.localOpen = open; this.hwAccordionOpenChange.emit(open);
    this.motion?.setOpen(this.localOpen);
  };
  /** @internal The state the accordion holds, which differs when the application declined or limited a change. */
  follow(open: boolean) { if (open !== this.localOpen) { this.localOpen = open; this.motion?.setOpen(open); } }
  ngAfterViewInit() { this.setupMotion(); }
  ngAfterViewChecked() { if (!this.motion) return; const disabled = this.disabled(); if (disabled !== this.wasDisabled) { this.wasDisabled = disabled; this.motion.refresh(); } }
  ngOnChanges(changes: import('@angular/core').SimpleChanges) {
    if (changes['hwAccordionOpen']) this.localOpen = this.hwAccordionOpen ?? false;
    if (!this.motion) this.initialOpen = this.desired;
    else if (this.hwAccordionGroup !== this.group) this.setupMotion();
    else this.motion.setOpen(this.desired);
  }
  private group?: string;
  private setupMotion() {
    this.motion?.destroy(); this.group = this.hwAccordionGroup;
    if (this.group) this.element.setAttribute('name', this.group); else this.element.removeAttribute('name');
    // A server render keeps native details semantics; motion starts with hydration.
    if (!this.browser) return;
    this.motion = createAccordionMotion(this.element, this.element.querySelector<HTMLElement>(':scope > :is(.hw-accordion-content, .hw-collapsible-content)')!, this.change, { disabled: this.disabled });
    this.motion.setOpen(this.desired, true);
  }
  @HostListener('click', ['$event']) protected click(event: MouseEvent) {
    const target = event.target as Element;
    if (target.closest('summary')?.parentElement !== this.element) return;
    if (target.closest('a,button,input,select,textarea')) return;
    // Hydration plays a press again that the browser has answered already: `opened` is what the reader saw then.
    if (event.eventPhase === 101) { if (this.opened !== this.desired && !this.disabled()) this.change(this.opened); return; }
    event.preventDefault(); if (!this.disabled()) this.change(!this.desired);
  }
  @HostListener('toggle') protected toggle() { this.motion?.nativeToggle(); }
  ngOnDestroy() { this.motion?.destroy(); }
}
const title = '<ng-container [ngTemplateOutlet]="heading" [ngTemplateOutletContext]="{$implicit: item, index: index}" />';
@Component({selector: 'hw-accordion', exportAs: 'hwAccordion', standalone: true, imports: [HwAccordionMotionDirective, NgTemplateOutlet], host: forwardedAriaHost, template: `<ng-template #heading let-item let-index="index">@if (titleTemplate) {<ng-container [ngTemplateOutlet]="titleTemplate" [ngTemplateOutletContext]="{$implicit: item, index: index}" />} @else {<ng-container>{{ item.title }}</ng-container>}</ng-template>
<div class="hw-accordion" [attr.role]="ariaLabel || ariaLabelledby ? 'group' : null" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">
  @for (item of items; track item.value; let index = $index) {
    <details class="hw-accordion-item" [hwAccordionOpen]="current.includes(item.value)" [hwAccordionGroup]="exclusive ? groupName : undefined" (hwAccordionOpenChange)="request(item.value, $event)">
      <summary class="hw-accordion-trigger" [attr.aria-disabled]="disabled || item.disabled || null">@if (titleLevel) {${headingTemplate('titleLevel', title, ' class="hw-accordion-heading"')}} @else {${title}}</summary>
      <div class="hw-accordion-content">@if (contentTemplate) {<ng-container [ngTemplateOutlet]="contentTemplate" [ngTemplateOutletContext]="{$implicit: item, index: index}" />} @else {<ng-container>{{ item.content }}</ng-container>}</div>
    </details>
  }
  <ng-content />
</div>`})
export class HwAccordionComponent {
  @Input() items: readonly HwAccordionItem[] = [];
  /** Displays the title of each item in its summary; it must render text, which names the summary. */
  @Input() titleTemplate?: TemplateRef<{$implicit: HwAccordionItem; index: number}>;
  /** Displays the content of each item. */
  @Input() contentTemplate?: TemplateRef<{$implicit: HwAccordionItem; index: number}>;
  /** Written on the host, these name and describe the accordion as a group; the host keeps none of them. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  /** At most one item is open: opening one reports `[value]` once. */
  @Input({transform: booleanAttribute}) exclusive = false;
  /** `disabled` for every item. */
  @Input({transform: booleanAttribute}) disabled = false;
  /** Level of the titles, 1 to 6: one below the heading before the accordion. `false` prints them as plain text. */
  @Input() headingLevel: HeadingLevelOption = 3;
  protected get titleLevel() { return this.headingLevel !== false && normalizeHeadingLevel(this.headingLevel, 3); }
  @Input() groupName = injectId('hw-accordion');
  /** Values of the open items. Until it is given or an item is toggled, the items with `open` are open. */
  @Input() expanded?: readonly string[];
  @Output() readonly expandedChange = new EventEmitter<string[]>();
  protected get current(): readonly string[] { const values = this.expanded ?? this.items.filter(item => item.open).map(item => item.value); return this.exclusive ? values.slice(0, 1) : values; }
  /** A peer that closes because another item opened asks for a state that is already held: one change, one report. */
  protected request(value: string, open: boolean) {
    const current = this.current;
    if (open === current.includes(value)) return;
    const next = open ? this.exclusive ? [value] : [...current, value] : current.filter(other => other !== value);
    this.expanded = next; this.expandedChange.emit(next);
  }
  @ViewChildren(HwAccordionMotionDirective) private readonly details?: QueryList<HwAccordionMotionDirective>;
  ngAfterViewChecked() { const current = this.current; this.details?.forEach((details, index) => details.follow(current.includes(this.items[index]!.value))); }
}
