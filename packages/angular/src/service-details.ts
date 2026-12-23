import { Component, Input, TemplateRef } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { headingTemplate } from './heading-template';
import { HwTexts } from './text';
import type { HwDescriptionItem } from './description-list';

// The footer is always rendered, without white space, and the stylesheet hides it while no [hwServiceAction] content is projected.
@Component({selector: 'hw-service-details', exportAs: 'hwServiceDetails', standalone: true, imports: [NgTemplateOutlet], host: {'[attr.title]': 'null'}, template: `<article class="hw-service-details"><header>${headingTemplate('titleLevel', '{{ title }}')}@if (description) {<p>{{ description }}</p>}</header>@if (metadata.length) {<dl class="hw-description-list">@for (item of metadata; track $index) {<div><dt>{{ item.term }}</dt><dd>{{ item.description }}</dd></div>}</dl>}@if (requirements.length) {<section>@if (texts.need('requirementsLabel', requirementsLabel, 'requirements are given')) {${headingTemplate('innerLevel', '{{ requirementsLabel }}')}}<ul>@for (requirement of requirements; track $index; let index = $index) {<li>@if (requirementTemplate) {<ng-container [ngTemplateOutlet]="requirementTemplate" [ngTemplateOutletContext]="{$implicit: requirement, index: index}" />} @else {<ng-container>{{ requirement }}</ng-container>}</li>}</ul></section>}<ng-content /><footer><ng-content select="[hwServiceAction]" /></footer></article>`})
export class HwServiceDetailsComponent {
  @Input({required: true}) title = ''; @Input() description = '';
  /** Level of the title, 1 to 6; the requirements heading is one level below it. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected get innerLevel() { return normalizeHeadingLevel(this.headingLevel, 2, 1); }
  /** Service facts, printed as the application wrote them, as one description list. */
  @Input() metadata: readonly HwDescriptionItem[] = [];
  @Input() requirements: readonly string[] = [];
  /** Displays each requirement in its list item; the strings stay what is listed without it. */
  @Input() requirementTemplate?: TemplateRef<{$implicit: string; index: number}>;
  /** Heading of the requirements list. Required when requirements are given. */ @Input() requirementsLabel = ''; protected readonly texts = new HwTexts('hw-service-details');
}
