import { NgTemplateOutlet } from '@angular/common';
import { Component, Input, TemplateRef } from '@angular/core';
import { getMatchSegments } from '@hawiyah/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { hasText, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { injectId } from './ids';
import { itemOutlet } from './item-template';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

/** A short fact about an entry, such as its date or the size of a document. */
export interface HwResultListDetail {
  /** What the value is, before it. */
  label?: string;
  value: string;
  /** Machine-readable ISO value of a printed date. */
  dateTime?: string;
}
export interface HwResultListItem {
  id: string;
  title: string;
  /** The page of the entry. The title is its only link; without an address it is text. */
  href?: string;
  description?: string;
  /** The kind of the entry, as a badge before its details. */
  category?: string;
  metadata?: readonly HwResultListDetail[];
  /** A picture at the end of the entry. One with an empty alt is decoration, and hidden where a list has little room. */
  image?: { src: string; alt: string };
  /** The kind of a document, before its title. An entry with a picture shows none. */
  icon?: IconName;
}
export interface HwResultListSection { id: string; title: string; items: readonly HwResultListItem[] }

// The compiler reads a function of a template only when it is a declaration with one statement.
function marked(text: string): string { return `@for (part of parts(${text}); track $index) {@if (part.match) {<mark class="hw-result-match">{{ part.text }}</mark>} @else {{{ part.text }}}}`; }
function list(items: string, level: string): string { return `<ng-container [ngTemplateOutlet]="entries" [ngTemplateOutletContext]="{ $implicit: ${items}, level: ${level} }" />`; }
const body = `${headingTemplate('level', '<ng-container [ngTemplateOutlet]="title" [ngTemplateOutletContext]="{ $implicit: item }" />', ' class="hw-result-title"')}@if (item.description && full) {<p class="hw-result-description">${marked('item.description')}</p>}@if (itemTemplate) {${itemOutlet}}@if (item.category || item.metadata?.length) {<ul class="hw-result-metadata" role="list">@if (item.category) {<li><span class="hw-badge" data-tone="neutral">{{ item.category }}</span></li>}@for (detail of item.metadata; track $index) {<li>@if (detail.label) {<span class="hw-result-label">{{ detail.label }}</span>&ngsp;}<bdi>@if (detail.dateTime) {<time [attr.datetime]="detail.dateTime">{{ detail.value }}</time>} @else {{{ detail.value }}}</bdi></li>}</ul>}@if (actionsTemplate) {<div class="hw-result-actions"><ng-container [ngTemplateOutlet]="actionsTemplate" [ngTemplateOutletContext]="{ $implicit: item, index: index }" /></div>}`;

/** Results of a search, news or documents. The application sorts, searches and prints the dates; the component marks the words.
 * A single list needs a name: an aria-label or aria-labelledby written on the host, else label. */
@Component({
  selector: 'hw-result-list', exportAs: 'hwResultList', standalone: true, imports: [HwIconComponent, NgTemplateOutlet],
  template: `@if (sections) {<div class="hw-result-sections" [attr.role]="named ? 'group' : null" [attr.aria-label]="ariaLabel || label || null" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (section of sections; track section.id; let index = $index) {@if (section.items.length) {<section class="hw-result-section" [attr.aria-labelledby]="titleId(index)">${headingTemplate('level(0)', '{{ section.title }}', ' class="hw-result-section-title" [id]="titleId(index)"')}<ul class="hw-result-list" role="list" [attr.data-variant]="variant || null">${list('section.items', 'level(1)')}</ul></section>}}</div>} @else {<ul class="hw-result-list" role="list" [attr.data-variant]="variant || null" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">${list('items', 'level(0)')}</ul>}<ng-template #entries let-items let-level="level">@for (item of items; track item.id; let index = $index) {<li class="hw-result">@if (item.icon && !item.image && full) {<span class="hw-result-icon" aria-hidden="true"><hw-icon [name]="item.icon" /></span>}<div class="hw-result-body">${body}</div>@if (item.image && full) {<img class="hw-result-image" loading="lazy" [src]="item.image.src" [alt]="item.image.alt" />}</li>}</ng-template><ng-template #title let-item>@if (item.href !== undefined) {<a class="hw-link" [href]="item.href">${marked('item.title')}</a>} @else {${marked('item.title')}}</ng-template>`,
})
export class HwResultListComponent extends HwNamedRoot {
  protected readonly texts = new HwTexts('hw-result-list');
  private readonly baseId = injectId('hw-result-list');
  @Input() items: readonly HwResultListItem[] = [];
  /** Lists by section, each below its title, in place of items. A section without entries is left out. */
  @Input() sections?: readonly HwResultListSection[];
  /** Level of the titles of the entries, 1 to 6. With sections it is that of the sections, and the entries stand one below. */
  @Input() headingLevel: HeadingLevel = 3;
  /** compact prints the title and the details only. */
  @Input() variant?: 'default' | 'compact';
  /** The words of a search, marked wherever they stand in a title or a description. */
  @Input() query = '';
  /** Further content of an entry, after its description. */
  @Input() itemTemplate?: TemplateRef<{ $implicit: HwResultListItem; index: number }>;
  /** Buttons and links of an entry, below its details. Each needs a name that says which entry it is for. */
  @Input() actionsTemplate?: TemplateRef<{ $implicit: HwResultListItem; index: number }>;
  protected get full(): boolean { return this.variant !== 'compact'; }
  protected get named(): boolean { return hasText(this.label) || hasText(this.ariaLabel) || hasText(this.ariaLabelledby); }
  protected level(nested: number): HeadingLevel { return normalizeHeadingLevel(this.headingLevel, 3, nested); }
  protected titleId(index: number): string { return `${this.baseId}-section-${index + 1}`; }
  protected parts(text: string): { text: string; match: boolean }[] { return hasText(this.query) ? getMatchSegments(text, this.query) : [{ text, match: false }]; }
}
