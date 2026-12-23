import { Component, ElementRef, EventEmitter, forwardRef, inject, Input, Output } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getDirection } from '@hawiyah/core';
import type { Direction } from '@hawiyah/core';
import { createTypeahead, getNextEnabledIndex, isTypeaheadKey } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwExpandedValueControl } from './value-control';
import { fieldMessages, groupFocus } from './field';
import { HwTexts } from './text';

export interface HwTreeNode { id: string; label: string; disabled?: boolean; children?: readonly HwTreeNode[]; }
interface HwVisibleTreeNode<Item extends HwTreeNode> { node: Item; level: number; parent?: string; position: number; total: number; disabled?: boolean; }
@Component({selector: 'hw-tree-view', exportAs: 'hwTreeView', standalone: true, imports: [HwIconComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwTreeViewComponent), multi: true}], template: `@let field = frame;<ul class="hw-tree-view" role="tree" [attr.aria-label]="ariaLabel || (field.labelledBy ? label || null : texts.need('label', label))" [attr.aria-labelledby]="field.labelledBy" [attr.aria-disabled]="disabled" [attr.aria-describedby]="field.describedBy" [attr.aria-invalid]="field.invalid" [attr.dir]="dir || null" ${groupFocus}>@for (entry of visible; track entry.node.id) {<li role="treeitem" class="hw-tree-item" [attr.data-node]="entry.node.id" [attr.aria-level]="entry.level" [attr.aria-posinset]="entry.position" [attr.aria-setsize]="entry.total" [attr.aria-expanded]="entry.node.children?.length ? isExpanded(entry.node.id) : null" [attr.aria-selected]="value === entry.node.id" [attr.aria-disabled]="disabled || entry.node.disabled || null" [attr.aria-labelledby]="labelId(entry.node)" [style.--hw-tree-depth]="entry.level - 1" [tabIndex]="!disabled && !entry.node.disabled && focusId === entry.node.id ? 0 : -1" (focus)="focused = entry.node.id" (click)="select(entry.node)" (keydown)="keydown($event, entry)" (blur)="touch()">@if (entry.node.children?.length) {<button type="button" class="hw-tree-toggle" tabindex="-1" [disabled]="disabled || entry.node.disabled" [attr.aria-label]="isExpanded(entry.node.id) ? texts.call('getCollapseLabel', getCollapseLabel, [entry.node]) : texts.call('getExpandLabel', getExpandLabel, [entry.node])" (click)="$event.stopPropagation(); toggleNode(entry.node)"><hw-icon size="sm" [name]="isExpanded(entry.node.id) ? 'minus-sign' : 'add-01'" /></button>}<span [id]="labelId(entry.node)">{{ entry.node.label }}</span></li>}</ul><input type="hidden" [attr.name]="name || null" [attr.form]="form" [value]="value" [disabled]="disabled">${fieldMessages}`})
export class HwTreeViewComponent<Item extends HwTreeNode = HwTreeNode> extends HwExpandedValueControl<string> {
  /** Accessible name of the tree. Required unless aria-label, aria-labelledby or a surrounding hw-field names it. */ @Input() override label = ''; protected readonly texts = new HwTexts('hw-tree-view');
  /** Accessible names of the button that expands, and collapses, a branch. The button is for pointer and screen-reader activation and is not a tab stop. */
  @Input() getExpandLabel?: string | ((node: Item) => string); @Input() getCollapseLabel?: string | ((node: Item) => string);
  override value = ''; protected emptyValue() { return ''; } @Input() items: readonly Item[] = []; @Input() expanded: readonly string[] = []; @Input() dir?: Direction; @Output() readonly expandedChange = new EventEmitter<string[]>(); private readonly host: ElementRef<HTMLElement> = inject(ElementRef); protected focused = '';
  private readonly typeahead = createTypeahead();
  ngOnDestroy() { this.typeahead.reset(); }
  /** The label element of a node names its tree item, so the name of the toggle button is not part of it. */
  protected labelId(node: Item): string { return this.controlId + '-' + encodeURIComponent(node.id); }
  /** After a native reset the tab stop returns to the selected node; expanded branches stay as they are. */
  protected override afterReset() { this.focused = ''; }
  // The nodes of every level have the fields of the application's node type.
  protected get visible(): HwVisibleTreeNode<Item>[] { const entries: HwVisibleTreeNode<Item>[] = []; const visit = (nodes: readonly Item[], level: number, parent?: string) => nodes.forEach((node, index) => { entries.push({node, level, parent, position: index + 1, total: nodes.length, disabled: node.disabled}); if (node.children && this.isExpanded(node.id)) visit(node.children as readonly Item[], level + 1, node.id); }); visit(this.items, 1); return entries; }
  protected get focusId() { const entries = this.visible; return entries.find(entry => entry.node.id === this.focused && !entry.node.disabled)?.node.id ?? entries.find(entry => entry.node.id === this.value && !entry.node.disabled)?.node.id ?? entries.find(entry => !entry.node.disabled)?.node.id ?? ''; }
  protected isExpanded(id: string) { return this.expanded.includes(id); }
  protected toggleNode(node: Item) { if (this.disabled || node.disabled || !node.children?.length) return; const next = this.isExpanded(node.id) ? this.expanded.filter(id => id !== node.id) : [...this.expanded, node.id]; this.expanded = next; this.expandedChange.emit(next); this.focusNode(node.id); }
  protected select(node: Item) { if (!this.disabled && !node.disabled) { this.focused = node.id; this.update(node.id); } }
  private focusNode(id: string) { this.focused = id; this.changeDetector.detectChanges(); Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="treeitem"]')).find(element => element.dataset['node'] === id)?.focus(); }
  protected keydown(event: KeyboardEvent, entry: HwVisibleTreeNode<Item>) {
    if (this.disabled || entry.node.disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const entries = this.visible; const index = entries.findIndex(item => item.node.id === entry.node.id); const rtl = (this.dir ?? getDirection(this.host.nativeElement)) === 'rtl';
    if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = getNextEnabledIndex(index, event.key, entries, 'ltr', 'vertical', false); if (entries[next]) this.focusNode(entries[next]!.node.id); }
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { event.preventDefault(); if (entry.node.children?.length) { if (!this.isExpanded(entry.node.id)) this.toggleNode(entry.node); else { const child = entries.slice(index + 1).find(item => item.parent === entry.node.id && !item.node.disabled); if (child) this.focusNode(child.node.id); } } }
    else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) { event.preventDefault(); if (this.isExpanded(entry.node.id)) this.toggleNode(entry.node); else if (entry.parent) { const parent = entries.find(item => item.node.id === entry.parent); if (parent && !parent.node.disabled) this.focusNode(parent.node.id); } }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.select(entry.node); }
    // Type-ahead searches the visible nodes; an unmatched key keeps its default action.
    else if (!event.isComposing && isTypeaheadKey(event)) { const next = this.typeahead.next(event.key, entries.map(item => item.node.label), index, i => Boolean(entries[i]!.node.disabled)); if (next >= 0) { event.preventDefault(); this.focusNode(entries[next]!.node.id); } }
  }
}
