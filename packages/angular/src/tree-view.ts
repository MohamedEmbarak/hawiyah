import { booleanAttribute, Component, EventEmitter, forwardRef, Input, Output, signal } from '@angular/core';
import type { AfterViewChecked, OnDestroy, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getDirection, sameValue } from '@hawiyah/core';
import type { Direction, IconName } from '@hawiyah/core';
import { checkTreeNodes, createTreeStatusReader, createTypeahead, getTreeCommand, getTreeFallback, getTreePress, getTreeRange, getTreeRows, getTreeSelection, getTreeTabStop, hasTreeStatus, isTreeRowAvailable, prepareAnnouncer, toggleTreeSelection, toggleWholeTree } from '@hawiyah/core/internal';
import type { TreeRow, TreeSelection } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwExpandedValueControl } from './value-control';
import { fieldMessages, groupFocus } from './field';
import { HwObservedEmitter, injectIsBrowser } from './platform';
import { HwTexts } from './text';

export interface HwTreeNode {
  id: string;
  /** Names the row, and its first letters find it, also where `itemTemplate` displays it in another way. */
  label: string;
  disabled?: boolean;
  /** `false` for a node that only groups others: a press opens or closes it, and it is never the value. */
  selectable?: boolean;
  /** An icon before the label. */
  icon?: IconName;
  children?: readonly HwTreeNode[];
  /** There are children that are not loaded yet: the node opens, and (expandedChange) tells when to load them. */
  hasChildren?: boolean;
  /** The children load, or could not be loaded. A row below the open node says so. */
  status?: 'loading' | 'error';
  /** Every child, where a search has left only some of them in `children`. `filterTree` writes it. */
  allChildren?: readonly HwTreeNode[];
}
/** What (valueChange) reports, by what `value` is given: a list for a list, else a string. A template without [value] does not say which one it is. */
type Reported<Value> = 0 extends 1 & Value ? any : Value extends string ? string : string[];
const asList = (value: string | readonly string[]): readonly string[] => typeof value === 'string' ? value ? [value] : [] : value ?? [];

const rowAttributes = `role="treeitem" [attr.aria-level]="row.level" [style.--hw-tree-depth]="row.level - 1" [tabIndex]="stop === row.key ? 0 : -1" (focus)="focused = row.key" (click)="click(row)" (keydown)="keydown($event, row.key)" (blur)="touch()"`;
@Component({
  selector: 'hw-tree-view', exportAs: 'hwTreeView', standalone: true, imports: [HwIconComponent, NgTemplateOutlet],
  providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwTreeViewComponent), multi: true}],
  template: `@let field = frame; @let rows = treeRows; @let selection = checkedNodes; @let stop = tabStop(rows, selection); @let message = messages;
<ul class="hw-tree-view" [attr.role]="rows.length ? 'tree' : null" [attr.aria-multiselectable]="rows.length && multiple ? true : null" [attr.aria-label]="ariaLabel || (field.labelledBy ? label || null : texts.need('label', label))" [attr.aria-labelledby]="field.labelledBy" [attr.aria-disabled]="rows.length && disabled ? true : null" [attr.aria-describedby]="field.describedBy" [attr.aria-invalid]="field.invalid" [attr.dir]="dir || null" ${groupFocus}>
  @for (row of rows; track row.key) {
    @if (row.status; as status) {
      <li class="hw-tree-item hw-tree-status" ${rowAttributes} [attr.aria-disabled]="disabled || status === 'loading' || null">
        @if (status === 'loading') {<span class="hw-spinner" aria-hidden="true"></span>}
        <span class="hw-tree-label">{{ message[status] }}@if (status === 'error' ? message.retry : null; as retry) {&ngsp;<span class="hw-tree-retry">{{ retry }}</span>}</span>
      </li>
    } @else {
      @let node = row.node; @let off = disabled || node.disabled; @let state = selection?.states?.get(row.key); @let selected = selection ? state === true : node.selectable !== false && value === row.key;
      <li class="hw-tree-item" ${rowAttributes} [attr.aria-posinset]="row.position" [attr.aria-setsize]="row.count" [attr.aria-expanded]="row.branch ? row.open : null" [attr.aria-busy]="row.open && node.status === 'loading' || null" [attr.aria-selected]="multiple || node.selectable === false ? null : selected" [attr.aria-checked]="state" [attr.aria-disabled]="off || null" [attr.aria-labelledby]="labelId(node)">
        @if (row.branch) {<button type="button" class="hw-tree-toggle" tabindex="-1" [disabled]="off" [attr.aria-label]="row.open ? texts.call('getCollapseLabel', getCollapseLabel, [node]) : texts.call('getExpandLabel', getExpandLabel, [node])" (click)="$event.stopPropagation(); focusRow(row.key); toggle(row.key)"><hw-icon size="sm" name="arrow-down-01" /></button>}
        @if (state !== undefined) {<span class="hw-tree-checkbox" aria-hidden="true"></span>}
        @if (node.icon; as icon) {<hw-icon size="sm" [name]="icon" />}
        <span class="hw-tree-label" [id]="labelId(node)">@if (itemTemplate) {<ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{$implicit: node, index: row.position - 1, level: row.level, expanded: row.open, selected: selected}" />} @else {{{ node.label }}}</span>
      </li>
    }
  } @empty {
    @if (texts.need('emptyMessage', emptyMessage); as text) {<li class="hw-tree-empty">{{ text }}</li>}
  }
</ul>
@if (selection) {<input type="hidden" disabled [attr.form]="form">@for (id of selection.value; track id) {<input type="hidden" [attr.name]="name || null" [attr.form]="form" [value]="id" [disabled]="disabled">}} @else {<input type="hidden" [attr.name]="name || null" [attr.form]="form" [value]="value" [disabled]="disabled">}${fieldMessages}`,
})
export class HwTreeViewComponent<Value extends string | readonly string[] = string> extends HwExpandedValueControl<string | string[], string | readonly string[]> implements AfterViewChecked, OnDestroy {
  /** Accessible name of the tree. Required unless aria-label, aria-labelledby or a surrounding hw-field names it. */
  @Input() override label = '';
  protected readonly texts = new HwTexts('hw-tree-view');
  @Input() items: readonly HwTreeNode[] = [];
  /** The text in place of the nodes while there are none. */
  @Input({required: true}) emptyMessage = '';
  /** Several nodes can be checked, and the value is a list: every checked node in the order of the tree, and after them the ids that are not in `items`. */
  @Input({transform: booleanAttribute}) multiple = false;
  /** With `multiple`, a branch is checked with the available nodes below it. */
  @Input({transform: booleanAttribute}) cascade = true;
  override value = '' as Value;
  declare readonly valueChange: EventEmitter<Reported<Value>>;
  @Input() expanded: readonly string[] = [];
  @Output() readonly expandedChange = new EventEmitter<string[]>();
  @Input() dir?: Direction;
  /** Displays each node inside the element that names its row, in place of the label, so it keeps the words of the label. It holds no control. */
  @Input() itemTemplate?: TemplateRef<{ $implicit: HwTreeNode; index: number; level: number; expanded: boolean; selected: boolean }>;
  /** Accessible names of the button that expands, and collapses, a branch. The button is for pointer and screen-reader activation and is not a tab stop. */
  @Input() getExpandLabel?: string | ((node: HwTreeNode) => string);
  @Input() getCollapseLabel?: string | ((node: HwTreeNode) => string);
  /** The rows below a branch that loads and below one that could not be loaded. Required with `hasChildren` or `status`. */
  @Input() loadingMessage = '';
  @Input() errorMessage = '';
  /** What a press on the row of the error does. Required while a (retried) listener is bound. */
  @Input() retryLabel = '';
  /** The reader asks once more for the children of the node with this id. */
  @Output() readonly retried: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasRetryListener.set(observed));
  private readonly hasRetryListener = signal(false);

  protected focused?: string;
  private readonly typeahead = createTypeahead();
  private readonly browser = injectIsBrowser();
  protected emptyValue(): string | string[] { return this.multiple ? [] : ''; }
  // The empty value of a tree with several choices is [] and never '': a reset then reports a list, and an untouched tree reports nothing.
  override ngOnInit(): void { if (this.multiple && !Array.isArray(this.value)) this.value = asList(this.value) as Value; super.ngOnInit(); }
  ngOnDestroy(): void { this.typeahead.reset(); }
  /** After a native reset the tab stop returns to the chosen node; expanded branches stay as they are. */
  protected override afterReset(): void { this.focused = undefined; }

  /** The label element of a node names its tree item, so the name of the toggle button is not part of it. */
  protected labelId(node: HwTreeNode): string { return `${this.controlId}-${encodeURIComponent(node.id)}`; }
  protected get treeRows(): TreeRow<HwTreeNode>[] { return getTreeRows(this.items, this.expanded); }
  protected get checkedNodes(): TreeSelection | null { return this.multiple ? getTreeSelection(this.items, asList(this.value), this.cascade) : null; }
  protected tabStop(rows: readonly TreeRow[], selection: TreeSelection | null): string | undefined {
    return this.disabled ? undefined : getTreeTabStop(rows, this.focused, id => selection ? selection.states.get(id) === true : id === this.value);
  }
  protected get messages(): { loading?: string | null; error?: string | null; retry?: string | null } {
    if (!hasTreeStatus(this.items)) return {};
    const when = 'a node has hasChildren or status';
    return { loading: this.texts.need('loadingMessage', this.loadingMessage, when), error: this.texts.need('errorMessage', this.errorMessage, when), retry: this.hasRetryListener() ? this.texts.need('retryLabel', this.retryLabel, 'a (retried) listener is bound') : null };
  }

  private rowElements(): HTMLElement[] { return Array.from(this.hostElement.querySelectorAll<HTMLElement>('[role="treeitem"]')); }
  protected focusRow(key: string): void {
    this.focused = key; this.changeDetector.detectChanges();
    this.rowElements()[this.treeRows.findIndex(row => row.key === key)]?.focus();
  }
  // The row in focus can go while its children load or after a search. The focus then goes to the branch that is still there.
  private shown: readonly TreeRow<HwTreeNode>[] = [];
  private lost?: string;
  override ngDoCheck(): void {
    super.ngDoCheck(); if (!this.browser) return;
    const active = (this.hostElement.getRootNode() as Document | ShadowRoot).activeElement;
    this.lost = this.hostElement.contains(active) ? this.shown[this.rowElements().findIndex(element => element.contains(active))]?.key : undefined;
  }
  private readonly say = createTreeStatusReader();
  ngAfterViewChecked(): void {
    if (!this.browser) return;
    const { shown: before, lost, messages } = this, rows = this.shown = this.treeRows;
    if (hasTreeStatus(this.items)) prepareAnnouncer();
    this.say(rows, status => messages[status] ?? undefined);
    this.lost = undefined; if (lost === undefined || rows.some(row => row.key === lost)) return;
    const branch = getTreeFallback(before, rows, lost); if (branch !== undefined && !this.disabled) this.focusRow(branch);
  }

  /** The last row that a press changed: where a range starts. */
  private anchor?: string;
  private change(next: string | readonly string[]): void { if (!sameValue(next, this.value)) this.update(typeof next === 'string' ? next : [...next]); }
  private toggleCheck(key: string): void { this.anchor = key; this.change(toggleTreeSelection(this.items, asList(this.value), key, this.cascade)); }
  protected toggle(key: string, open = !this.expanded.includes(key)): void {
    if (open === this.expanded.includes(key)) return;
    const next = open ? [...this.expanded, key] : this.expanded.filter(id => id !== key);
    this.expanded = next; this.expandedChange.emit([...next]);
  }
  private press(row: TreeRow<HwTreeNode>): void {
    const action = getTreePress(row, this.multiple);
    if (action === 'select') this.change(row.key);
    else if (action === 'check') this.toggleCheck(row.key);
    else if (action === 'toggle') this.toggle(row.key);
    else if (action === 'retry') this.retried.emit(row.node.id);
  }
  protected click(row: TreeRow<HwTreeNode>): void { if (this.disabled || !isTreeRowAvailable(row)) return; this.focusRow(row.key); this.press(row); }
  protected keydown(event: KeyboardEvent, key: string): void {
    const { items, cascade, multiple, typeahead, messages } = this, rows = this.treeRows, index = rows.findIndex(row => row.key === key), row = rows[index];
    const command = this.disabled ? undefined : getTreeCommand(event, { rows, index, direction: this.dir ?? getDirection(this.hostElement), multiple, typeahead, getText: ({ status, node }) => status ? messages[status] ?? '' : (node as HwTreeNode).label });
    if (!command || !row) return;
    event.preventDefault();
    if (command.type === 'focus') this.focusRow(command.key);
    else if (command.type === 'extend') { this.focusRow(command.key); this.toggleCheck(command.key); }
    else if (command.type === 'toggle') this.toggle(key, !row.open);
    else if (command.type === 'press') this.press(row);
    else if (command.type === 'range') { const range = getTreeRange(rows, this.anchor, key); this.anchor = key; this.change(checkTreeNodes(items, asList(this.value), range, cascade)); }
    else if (command.type === 'all') this.change(toggleWholeTree(items, asList(this.value), cascade));
  }
}
