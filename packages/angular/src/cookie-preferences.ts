import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, Output, TemplateRef } from '@angular/core';
import { sameValue } from '@hawiyah/core';
import type { CookieCategory, HeadingLevel } from '@hawiyah/core';
import { getCookieSelection, hasText, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { HwCollapsibleComponent } from './collapsible';
import { consentAnswer, consentChoice, consentError, HwConsentFlow } from './consent-flow';
import { headingTemplate } from './heading-template';
import { injectId } from './ids';
import { HwSwitchComponent } from './switch';
import { HwTexts } from './text';

export type HwCookieCategory = CookieCategory;
type Save = 'confirm' | 'reject' | 'accept';
/** The kinds of cookies of a service, each with a switch. The host is the region, as that of hw-cookie-consent: role="region",
 * named by its heading unless the application writes an aria-label or aria-labelledby on it, as inside a dialog that has the
 * title. A button emits (saved) with the ids that are on; nothing is stored and no script is blocked. Then the settings stay as
 * they are, or `successMessage` takes their place until the reader hides it or takes the choice back. */
@Component({selector: 'hw-cookie-preferences', exportAs: 'hwCookiePreferences', standalone: true, imports: [HwCollapsibleComponent, HwSwitchComponent, NgTemplateOutlet], host: {class: 'hw-cookie-preferences'}, template: `@if (heading; as text) {${headingTemplate('titleLevel', '{{ text }}', ` [id]="titleId" [attr.hidden]="answered ? '' : null"`)}}@if (answered) {${consentAnswer}} @else {@if (description.trim()) {<p>{{ description }}</p>}@if (policyHref) {<a class="hw-link" [href]="policyHref">{{ texts.need('policyLabel', policyLabel, 'policyHref is set') }}</a>}<ng-content /><ul class="hw-cookie-preferences-list" role="list">@for (category of categories; track category.id; let index = $index) {<li><hw-switch [controlId]="id + '-' + index" [label]="category.label" [hint]="category.description ?? ''" [value]="on.includes(category.id)" [readOnly]="!!category.required || state === 'loading'" [aria-describedby]="category.required ? id + '-' + index + '-required' : null" (valueChange)="choose(category, $event)" />@if (category.required) {@if (texts.need('requiredLabel', requiredLabel, 'a category is required'); as text) {<span class="hw-cookie-preferences-required" [id]="id + '-' + index + '-required'">{{ text }}</span>}}@if (detailsTemplate) {@if (texts.call('getDetailsLabel', getDetailsLabel, [category], 'detailsTemplate is given'); as text) {<hw-collapsible [label]="text"><ng-container [ngTemplateOutlet]="detailsTemplate" [ngTemplateOutletContext]="{$implicit: category, index: index}" /></hw-collapsible>}}</li>}</ul>${consentError}<div class="hw-button-group"><button type="button" class="hw-button" data-variant="primary" data-size="md" ${consentChoice('confirm')} (click)="save('confirm')">{{ texts.need('confirmLabel', confirmLabel) }}</button><button type="button" class="hw-button" [attr.data-variant]="choiceVariant" data-size="md" ${consentChoice('reject')} (click)="save('reject')">{{ texts.need('rejectLabel', rejectLabel) }}</button>@if (acceptLabel.trim()) {<button type="button" class="hw-button" [attr.data-variant]="choiceVariant" data-size="md" ${consentChoice('accept')} (click)="save('accept')">{{ acceptLabel }}</button>}</div>}`})
export class HwCookiePreferencesComponent extends HwConsentFlow {
  protected readonly texts = new HwTexts('hw-cookie-preferences');
  protected readonly id = injectId('hw-cookie-preferences'); protected readonly titleId = `${this.id}-title`;
  protected override readonly stays = true;
  @Input({required: true}) categories: readonly HwCookieCategory[] = [];
  /** The ids of the categories that are on. The required ones are on without being named here, and every report holds them. */
  @Input() selected: readonly string[] = [];
  @Output() readonly selectedChange = new EventEmitter<string[]>();
  /** The reader pressed one of the buttons: the categories that are on from now on. */
  @Output() readonly saved = new EventEmitter<string[]>();
  /** Heading and accessible name of the region. Required unless an aria-label or aria-labelledby on the host names it. */
  @Input() title = ''; @Input() description = '';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  /** Says beside a required category that it is always on. Required with such a category. */
  @Input() requiredLabel = '';
  /** The button that saves the present choice, and the one that leaves only the required categories on. */
  @Input({required: true}) confirmLabel = ''; @Input({required: true}) rejectLabel = '';
  /** The button that switches every category on. Not rendered without it. */
  @Input() acceptLabel = '';
  /** The look of reject and accept, which never differ. The button that saves the present choice is the main one. */
  @Input() choiceVariant: 'primary' | 'secondary' = 'secondary';
  /** A policy link is rendered when policyHref is set, and then needs policyLabel. */
  @Input() policyHref = ''; @Input() policyLabel = '';
  /** Content of a collapsible part below a category, such as the list of its cookies: `$implicit` is the category, `index` its place. */
  @Input() detailsTemplate?: TemplateRef<{ $implicit: HwCookieCategory; index: number }>;
  /** Text that opens the details of a category: a function, or a string with `{label}`. Required with `detailsTemplate`. A
   * category for which it is empty has no details. */
  @Input() getDetailsLabel?: string | ((category: HwCookieCategory) => string);
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected get heading(): string | null { return this.named ? hasText(this.title) ? this.title : null : this.texts.need('title', this.title); }
  protected get on(): string[] { return getCookieSelection(this.categories, this.selected); }
  private before: readonly string[] = [];
  private select(ids: readonly string[]): string[] {
    const { on } = this, next = getCookieSelection(this.categories, ids);
    this.selected = next; if (!sameValue(next, on)) this.selectedChange.emit(next);
    return next;
  }
  protected choose(category: HwCookieCategory, checked: boolean): void { this.select(checked ? [...this.on, category.id] : this.on.filter(id => id !== category.id)); }
  protected save(kind: Save): void {
    this.answer(kind, () => { this.before = this.on; this.saved.emit([...this.select(kind === 'confirm' ? this.on : kind === 'reject' ? [] : this.categories.map(({ id }) => id))]); });
  }
  // Undo shows the switches as they were when the button was pressed.
  protected override restore(): void { this.select(this.before); }
}
