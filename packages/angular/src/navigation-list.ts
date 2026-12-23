// Internal: the one list that NavigationDrawer and SideNavigation render. Not part of the package entry.
import { booleanAttribute, Directive, EventEmitter, Input, Output } from '@angular/core';
import type { DoCheck, TemplateRef } from '@angular/core';
import { getNavigationGroupEntries, sameValue, type NavigationItem, type NavigationLinkItem } from '@hawiyah/core';
import { checkNavigationActions, followNavigationGroups, getNavigationEntries, getNavigationGroups, getNavigationItemKind, getOpenNavigationGroups, isNavigationCurrentShown, isNavigationGroupCurrent, isNavigationLinkCurrent, toggleNavigationGroup, type NavigationGroup } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { injectId } from './ids';
import { externalTemplate, linkContentTemplate, linkIconTemplate } from './link-content';
import type { HwTexts } from './text';

declare const ngDevMode: unknown;

/** The item model of NavigationDrawer and SideNavigation, as in core: a link, a group with `children`, a section or an
 * action. One array feeds both components. */
export type HwNavigationDrawerItem = NavigationItem;
/** An entry as the template reads it: the fields of a link may be asked of every type. */
type Entry = HwNavigationDrawerItem & Partial<Pick<NavigationLinkItem, 'href' | 'external' | 'disabled'>>;

const label = `@if (itemTemplate) {<span class="hw-navigation-drawer-label" [attr.lang]="item.lang || null"><ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{ $implicit: item, index: index, level: level, current: holdsCurrent(item) }" /></span>} @else if (item.description) {<span class="hw-navigation-drawer-copy"><span class="hw-navigation-drawer-label" [attr.lang]="item.lang || null">{{ item.label }}</span><span class="hw-navigation-drawer-description">{{ item.description }}</span></span>} @else {<span class="hw-navigation-drawer-label" [attr.lang]="item.lang || null">{{ item.label }}</span>}`;
function row(words: string): string { return `<ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: item, index: index, level: level, words: ${words} }" />`; }

/** The `row` and `list` templates, interpolated into the template of both components, so the markup inside the two
 * navigations is the same for the same items. They add no element of their own. A component that uses them extends
 * HwNavigationList and imports HwIconComponent and NgTemplateOutlet.
 * In a list `parent` is the group around it, `path` its position for ids, `level` counts the groups around it from 1, and
 * `inSection` says that a section holds it. `open` is an attribute binding: the server render carries it. */
export const navigationListTemplate = `<ng-template #row let-item let-index="index" let-level="level" let-words="words">${linkContentTemplate('item', linkIconTemplate('item'), label, 'words')}</ng-template><ng-template #list let-items let-parent="parent" let-path="path" let-level="level" let-inSection="inSection" let-id="id" let-labelledby="labelledby"><ul [attr.id]="id" [attr.aria-labelledby]="labelledby">@for (item of rendered(items, inSection); track item.id; let index = $index) {@if (item.type === 'section') {<li class="hw-navigation-section" [attr.data-hw-value]="item.id">@if (item.label) {${headingTemplate('sectionLevel', '{{ item.label }}', ' class="hw-navigation-section-heading" [id]="path + \'-\' + index"')}}<ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: item.children, parent: parent, path: path + '-' + index, level: level, inSection: true, labelledby: item.label ? path + '-' + index : null }" /></li>} @else {<li [attr.data-hw-value]="item.id">@switch (kind(item)) {@case ('action') {<button type="button" class="hw-navigation-drawer-row" (click)="action.emit(item.id)">${row('null')}</button>}@case ('group') {<details class="hw-navigation-drawer-group" [attr.name]="exclusive ? listId + '-' + parent : null" [attr.open]="isGroupOpen(item.id) ? '' : null" [attr.data-current]="holdsCurrent(item) ? 'true' : null" (toggle)="groupToggled($event, item.id)"><summary class="hw-navigation-drawer-row" (click)="groupPressed($event, item.id)">${row('null')}</summary><ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: entries(item), parent: item.id, path: path + '-' + index, level: level + 1, inSection: inSection }" /></details>}@case ('link') {<a class="hw-navigation-drawer-row" [href]="item.href" ${externalTemplate('item.external')} [attr.aria-current]="isCurrent(item) ? 'page' : null">${row("item.external ? texts.need('externalLabel', externalLabel, 'a link is external') : null")}</a>}@default {<span class="hw-navigation-drawer-row" [attr.aria-disabled]="item.disabled ? 'true' : null">${row('null')}</span>}}</li>}}</ul></ng-template>`;
/** The list itself, where the component shows it. `id` is a template expression. */
export function navigationListOutlet(id = 'null'): string { return `<ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: items, parent: '', path: listId, level: 1, inSection: false, id: ${id} }" />`; }

/** The inputs, outputs and state that the list needs. */
@Directive()
export abstract class HwNavigationList implements DoCheck {
  abstract items: readonly HwNavigationDrawerItem[];
  protected abstract readonly texts: HwTexts;
  /** The selector of the component, which reports what the application left out. */
  protected abstract readonly component: string;
  /** Level of the headings of sections. */
  protected abstract get sectionLevel(): number;
  /** Ids of the open groups. Until it is given, these are the groups with `expanded` and those around the current page, and
   * they follow it when it moves. While it is given, a new current page only adds the groups around it. */
  @Input() expanded?: readonly string[];
  @Output() readonly expandedChange = new EventEmitter<string[]>();
  /** At most one group of each level is open: opening one closes the others in the same change. */
  @Input({ transform: booleanAttribute }) exclusive = false;
  /** Words after a link of another site, for a screen reader, such as "(opens in a new tab)". Required when an entry is external. */
  @Input() externalLabel = '';
  /** Displays the inside of each entry between its icon and its badge: text and artwork, no link and no button. It shows the
   * words of `label`, which stays the name of the entry wherever a string is needed. `level` counts from 1. */
  @Input() itemTemplate?: TemplateRef<{ $implicit: HwNavigationDrawerItem; index: number; level: number; current: boolean }>;
  /** A press on an entry of the type `action`, with its id. */
  @Output() readonly action = new EventEmitter<string>();

  protected readonly listId = injectId('hw-navigation');
  protected readonly rendered = getNavigationEntries as (items: readonly HwNavigationDrawerItem[], inSection: boolean) => readonly Entry[];
  protected readonly entries: (item: HwNavigationDrawerItem) => readonly HwNavigationDrawerItem[] = getNavigationGroupEntries;
  protected readonly kind = getNavigationItemKind; protected readonly isCurrent = isNavigationLinkCurrent; protected readonly holdsCurrent = isNavigationGroupCurrent;
  private groups?: readonly NavigationGroup[];
  private given?: readonly string[];
  private held: readonly string[] = [];
  /** Whether every group around the current link is open. */
  protected get currentShown(): boolean { return isNavigationCurrentShown(this.groups ?? [], this.shown); }
  private get shown(): readonly string[] { return getOpenNavigationGroups(this.groups ?? [], this.held, this.exclusive); }
  protected isGroupOpen(id: string): boolean { return this.shown.includes(id); }
  /** Returns nothing, as the listeners below: Angular cancels an event whose template listener returns false. */
  protected groupPressed(event: Event, id: string): void { event.preventDefault(); this.toggleGroup(id, !this.isGroupOpen(id)); }
  /** The browser opens a group by itself, for example when it finds text in it. */
  protected groupToggled(event: Event, id: string): void { const { open } = event.currentTarget as HTMLDetailsElement; if (open !== this.isGroupOpen(id)) this.toggleGroup(id, open); }
  private toggleGroup(id: string, open: boolean): void {
    const next = toggleNavigationGroup(this.groups ?? [], this.held, id, open, this.exclusive); if (sameValue(next, this.held)) return;
    this.held = next; this.expandedChange.emit([...next]);
  }
  ngDoCheck(): void {
    const groups = getNavigationGroups(this.items), before = this.groups; this.groups = groups;
    if (this.expanded !== this.given) { this.given = this.expanded; this.held = this.expanded ?? this.held; }
    if (before) {
      const next = followNavigationGroups(groups, before, this.held, this.expanded !== undefined, this.exclusive);
      // Reported after this pass, in which the application may not change what it has already bound.
      if (!sameValue(next, this.held)) { this.held = next; queueMicrotask(() => this.expandedChange.emit([...next])); }
    } else if (!this.expanded) this.held = getOpenNavigationGroups(groups, undefined, this.exclusive);
    if ((typeof ngDevMode === 'undefined' || ngDevMode !== false) && !this.action.observed) checkNavigationActions(this.component, this.items, '(action)');
  }
}
