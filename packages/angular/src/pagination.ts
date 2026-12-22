import { booleanAttribute, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { getPaginationItems } from '@hawiyah/core';
import { normalizePaginationPage, normalizePaginationTotal } from '@hawiyah/core/internal';
import { observeAngularFieldPresence } from './field-presence';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

@Component({ selector: 'hw-pagination', standalone: true, template: `<nav #root class="hw-pagination" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-disabled]="disabled || null" [hidden]="hideOnSinglePage && total === 1" (keydown)="key($event)" (click)="guardClick($event)">
<button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-previous type="button" [attr.aria-label]="texts.need('previousLabel', previousLabel)" [disabled]="disabled" [attr.aria-disabled]="!disabled && current === 1 ? 'true' : null" (click)="select(current - 1)"></button>
@for (item of entries; track item.page || -item.start) {
  @if (item.page) {<button class="hw-button hw-pagination-item" data-variant="ghost" [attr.data-hw-page]="item.page" type="button" [disabled]="disabled" [attr.aria-current]="item.page === current ? 'page' : null" [attr.aria-label]="texts.call('getPageLabel', getPageLabel, [item.page])" (click)="select(item.page)">{{ formatPage(item.page) }}</button>}
  @else if (disabled) {<span class="hw-pagination-ellipsis" aria-hidden="true">…</span>}
  @else {<details class="hw-pagination-gap" (toggle)="toggled($event)"><summary class="hw-pagination-gap-trigger" [attr.aria-label]="texts.call('getGapLabel', getGapLabel, [item.start, item.end])">…</summary><div class="hw-pagination-menu">
    @if (item.end - item.start < 100) {@for (number of gapPages(item); track number) {<button class="hw-button hw-pagination-item" data-variant="ghost" [attr.data-hw-page]="number" type="button" [attr.aria-label]="texts.call('getPageLabel', getPageLabel, [number])" (click)="gapSelect($event, number)">{{ formatPage(number) }}</button>}}
    @else {<div #jumpGroup class="hw-pagination-jump" (keydown.enter)="jumpKey($event, jumpGroup, item)"><label class="hw-label">{{ texts.need('jumpLabel', jumpLabel) }}<input class="hw-input" data-hw-jump-input data-hw-filled="true" form="" type="number" inputmode="numeric" required [min]="item.start" [max]="item.end" step="1" [value]="item.start" (input)="jumpInput($event)"></label><button type="button" class="hw-button" data-hw-jump-submit (click)="jump(jumpGroup, item)">{{ texts.need('goLabel', goLabel) }}</button></div>}
  </div></details>}
}
<button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-next type="button" [attr.aria-label]="texts.need('nextLabel', nextLabel)" [disabled]="disabled" [attr.aria-disabled]="!disabled && current === total ? 'true' : null" (click)="select(current + 1)"></button>
</nav>` })
export class HwPaginationComponent extends HwNamedRoot {
  constructor() { super(); observeAngularFieldPresence(); }
  @Input() page = 1;
  @Input() totalPages = 1;
  @Input({required: true}) previousLabel = '';
  @Input({required: true}) nextLabel = '';
  /** Accessible name of a page button. */
  @Input({required: true}) getPageLabel!: (page: number) => string;
  @Input() formatPage: (page: number) => string = String;
  @Input() siblingCount = 1;
  @Input({transform: booleanAttribute}) disabled = false;
  @Input({transform: booleanAttribute}) hideOnSinglePage = false;
  /** Accessible name of a gap disclosure; start and end are the first and last hidden page. */
  @Input({required: true}) getGapLabel!: (start: number, end: number) => string;
  /** Label of the page-number input inside a long gap. */
  @Input({required: true}) jumpLabel = '';
  /** Text of the button that submits the page number. */
  @Input({required: true}) goLabel = '';
  protected readonly texts = new HwTexts('hw-pagination');
  @Output() readonly pageChange = new EventEmitter<number>();
  @ViewChild('root') private root?: ElementRef<HTMLElement>;
  private pendingFocus = false;
  private ancestorObserver?: MutationObserver;
  private outside = (event: Event) => {if(this.root && !this.root.nativeElement.contains(event.target as Node)) this.close();};
  protected get total(): number { return normalizePaginationTotal(this.totalPages); }
  protected get current(): number { return normalizePaginationPage(this.page, this.total); }
  protected get entries() { return getPaginationItems(this.current, this.total, this.siblingCount).map(item => typeof item === 'number' ? {page: item, start: 0, end: 0} : {page: 0, ...item}); }
  protected gapPages(item: {start: number; end: number}): number[] { return item.end - item.start < 100 ? Array.from({length: item.end - item.start + 1}, (_, index) => item.start + index) : []; }
  private close(except?: HTMLDetailsElement) { this.root?.nativeElement.querySelectorAll<HTMLDetailsElement>('.hw-pagination-gap[open]').forEach(details => {if(details !== except) details.open = false;}); }
  private blocked() { return this.disabled || !!this.root?.nativeElement.querySelector<HTMLButtonElement>(':scope > [data-hw-page]')?.matches(':disabled'); }
  private syncInherited() {
    const unavailable=this.blocked();
    this.root?.nativeElement.querySelectorAll<HTMLElement>('.hw-pagination-gap > summary').forEach(summary => {
      if(unavailable) {summary.setAttribute('aria-disabled','true');summary.tabIndex=-1;}
      else {summary.removeAttribute('aria-disabled');summary.removeAttribute('tabindex');}
    });
    if(unavailable) this.close();
  }
  ngAfterViewInit() {
    const node=this.root?.nativeElement;if(!node)return;
    node.ownerDocument.addEventListener('click',this.outside);
    const Observer=node.ownerDocument.defaultView?.MutationObserver;
    this.ancestorObserver=Observer?new Observer(()=>this.syncInherited()):undefined;
    for(let ancestor=node.parentElement;ancestor;ancestor=ancestor.parentElement) if(ancestor.tagName==='FIELDSET')this.ancestorObserver?.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    this.syncInherited();
  }
  ngOnDestroy() { this.root?.nativeElement.ownerDocument.removeEventListener('click', this.outside);this.ancestorObserver?.disconnect(); }
  ngOnChanges() { this.close(); }
  protected guardClick(event: MouseEvent) { if(this.blocked()) {event.preventDefault();event.stopPropagation();this.syncInherited();} }
  ngAfterViewChecked() { this.syncInherited();if(this.pendingFocus) {this.pendingFocus = false; this.root?.nativeElement.querySelector<HTMLElement>('[aria-current="page"]')?.focus();} }
  protected toggled(event: Event) { const details = event.currentTarget as HTMLDetailsElement; if(this.blocked()) this.syncInherited();else if(details.open) this.close(details); }
  protected key(event: KeyboardEvent) {
    if(this.blocked() && ['Enter',' '].includes(event.key)) {event.preventDefault();this.syncInherited();return;}
    if(event.defaultPrevented || event.key !== 'Escape') return;
    const details = (event.target as HTMLElement).closest<HTMLDetailsElement>('.hw-pagination-gap[open]');
    if(details) {event.preventDefault(); details.open = false; details.querySelector<HTMLElement>('summary')?.focus();}
  }
  protected select(page: number, gap?: HTMLDetailsElement | null): void {
    if(this.blocked() || !Number.isFinite(page)) return;
    const next = normalizePaginationPage(page, this.total), changed = next !== this.current; this.close();
    if(gap) {gap.querySelector<HTMLElement>('summary')?.focus(); this.pendingFocus = changed;}
    if(changed) {this.page = next; this.pageChange.emit(next);}
  }
  protected gapSelect(event: Event, page: number) { this.select(page, (event.currentTarget as HTMLElement).closest('details')); }
  protected jump(node: HTMLElement, item: {start: number; end: number}) {
    const input = node.querySelector<HTMLInputElement>('input');
    if(!input || this.blocked())return;
    input.dataset.hwJumpTouched='true';
    if(input.checkValidity() && Number.isInteger(input.valueAsNumber) && input.valueAsNumber >= item.start && input.valueAsNumber <= item.end) {input.removeAttribute('aria-invalid');this.select(input.valueAsNumber, node.closest('details'));}
    else {input.setAttribute('aria-invalid','true');input.reportValidity();}
  }
  protected jumpInput(event: Event) {const input=event.currentTarget as HTMLInputElement;if(input.dataset.hwJumpTouched==='true'){if(input.checkValidity())input.removeAttribute('aria-invalid');else input.setAttribute('aria-invalid','true');}}
  protected jumpKey(event: Event, node: HTMLElement, item: {start: number; end: number}) { event.preventDefault(); this.jump(node, item); }
}
