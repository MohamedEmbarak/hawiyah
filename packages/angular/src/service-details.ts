import { Component, Input, TemplateRef } from '@angular/core';
import { hasText, normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { headingTemplate } from './heading-template';
import { HwIconComponent } from './icon';
import { HwLinkDirective } from './link';
import { injectId } from './ids';
import { HwTexts } from './text';
import type { HwDescriptionItem } from './description-list';

/** One step: its content, and a title above it. */
export interface HwServiceStep { id?: string; title?: string; content: string }
/** A document that the reader needs. With `href` its name is a link to the file, and `meta` says what the file is, in one
 * text such as "PDF, 240 KB". Without `href` it is a name with its description. */
export interface HwServiceDocument { id?: string; label: string; href?: string; description?: string; meta?: string }

// The compiler reads these while it builds: functions with one return and no arrow.
function outlet(name: string, context = 'null'): string { return `<ng-container [ngTemplateOutlet]="${name}" [ngTemplateOutletContext]="${context}" />`; }
function section(name: 'steps' | 'requirements' | 'documents', list: string): string { return `@if (${name}.length) {<section>@if (texts.need('${name}Label', ${name}Label, '${name} are given'); as heading) {${headingTemplate('innerLevel', '{{ heading }}')}}${list}</section>}`; }
const steps = section('steps', `<ol class="hw-service-steps" role="list">@for (step of steps; track key(step, $index); let index = $index) {<li>@if (stepTemplate) {${outlet('stepTemplate', '{$implicit: step, index: index}')}} @else if (parts(step); as item) {@if (item.title) {<div class="hw-service-step-title">{{ item.title }}</div>}<div>{{ item.content }}</div>} @else {<ng-container>{{ step }}</ng-container>}</li>}</ol>`);
const requirements = section('requirements', `<ul>@for (requirement of requirements; track $index; let index = $index) {<li>@if (requirementTemplate) {${outlet('requirementTemplate', '{$implicit: requirement, index: index}')}} @else {<ng-container>{{ requirement }}</ng-container>}</li>}</ul>`);
const documents = section('documents', `<ul class="hw-service-documents" role="list">@for (item of documents; track key(item, $index); let index = $index) {<li>@if (documentTemplate) {${outlet('documentTemplate', '{$implicit: item, index: index}')}} @else {@let meta = item.meta ? id + '-document-' + (index + 1) : null;@if (item.href) {<a hwLink [attr.href]="item.href" [attr.aria-describedby]="meta"><hw-icon name="download-01" />{{ item.label }}</a>} @else {<hw-icon name="file-01" />{{ item.label }}}@if (meta) {{{ ' ' }}<bdi class="hw-service-document-meta" [id]="meta">{{ item.meta }}</bdi>}@if (item.description) {<div class="hw-service-document-description">{{ item.description }}</div>}}</li>}</ul>`);
const facts = '@if (metadata.length) {<dl class="hw-description-list">@for (item of metadata; track $index) {<div><dt>{{ item.term }}</dt><dd>{{ item.description }}</dd></div>}</dl>}';

/** The facts of a service, what it asks for and the action. With `steps`, `documents` or `metadataLabel` the facts stand in a
 * card beside the rest, and the content of [hwServiceContact], [hwServiceFaq] and [hwServiceAction] follows them there. */
// The places of projected content are always rendered, without white space, and the stylesheet hides an empty one.
@Component({selector: 'hw-service-details', exportAs: 'hwServiceDetails', standalone: true, imports: [NgTemplateOutlet, HwIconComponent, HwLinkDirective], host: {'[attr.title]': 'null'}, template: `<article class="hw-service-details" [attr.data-layout]="columns ? 'columns' : null"><header>${headingTemplate('titleLevel', '{{ title }}')}@if (description) {<p>{{ description }}</p>}</header>@if (columns) {<div class="hw-service-layout"><div class="hw-service-main">${steps}${outlet('conditions')}${documents}${outlet('content')}</div>@let name = metadata.length ? texts.need('metadataLabel', metadataLabel, 'the facts, contact or faq stand in a card') : metadataLabel;<aside class="hw-service-aside" [attr.aria-labelledby]="name ? id + '-facts' : null">@if (name) {${headingTemplate('innerLevel', '{{ name }}', ` [id]="id + '-facts'"`)}}${outlet('facts')}${outlet('contact')}${outlet('faq')}${outlet('action')}</aside></div>} @else {${outlet('facts')}${outlet('conditions')}${outlet('content')}${outlet('contact')}${outlet('faq')}<footer>${outlet('action')}</footer>}</article><ng-template #facts>${facts}</ng-template><ng-template #conditions>${requirements}</ng-template><ng-template #content><ng-content /></ng-template><ng-template #contact><ng-content select="[hwServiceContact]" /></ng-template><ng-template #faq><ng-content select="[hwServiceFaq]" /></ng-template><ng-template #action><ng-content select="[hwServiceAction]" /></ng-template>`})
export class HwServiceDetailsComponent {
  @Input({required: true}) title = ''; @Input() description = '';
  /** Level of the title, 1 to 6; the headings of the parts are one level below it. */
  @Input() headingLevel: HeadingLevel = 2;
  /** Service facts, printed as the application wrote them, as one description list. */
  @Input() metadata: readonly HwDescriptionItem[] = [];
  /** Heading of the card of the facts. Required when the facts stand in it. */
  @Input() metadataLabel = '';
  @Input() steps: readonly (string | HwServiceStep)[] = [];
  /** Heading of the steps. Required when steps are given. */
  @Input() stepsLabel = '';
  /** Displays each step in its list item, beside the number. */
  @Input() stepTemplate?: TemplateRef<{$implicit: string | HwServiceStep; index: number}>;
  @Input() requirements: readonly string[] = [];
  /** Heading of the requirements list. Required when requirements are given. */
  @Input() requirementsLabel = '';
  /** Displays each requirement in its list item; the strings stay what is listed without it. */
  @Input() requirementTemplate?: TemplateRef<{$implicit: string; index: number}>;
  @Input() documents: readonly HwServiceDocument[] = [];
  /** Heading of the documents. Required when documents are given. */
  @Input() documentsLabel = '';
  /** Displays each document in its list item. */
  @Input() documentTemplate?: TemplateRef<{$implicit: HwServiceDocument; index: number}>;
  protected readonly texts = new HwTexts('hw-service-details');
  protected readonly id = injectId('hw-service-details');
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected get innerLevel() { return normalizeHeadingLevel(this.headingLevel, 2, 1); }
  protected get columns(): boolean { return this.steps.length > 0 || this.documents.length > 0 || hasText(this.metadataLabel); }
  protected key(item: string | { id?: string }, index: number): string | number { return typeof item === 'object' && item.id || index; }
  protected parts(step: string | HwServiceStep): HwServiceStep | null { return typeof step === 'object' ? step : null; }
}
