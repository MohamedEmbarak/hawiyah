import { Component, Input } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { headingTemplate } from './heading-template';

/** The host is the empty state. [hwEmptyIcon] projects a decorative icon before the title, [hwEmptyAction] an action after the content.
 * The icon region is always rendered, without whitespace, and the stylesheet hides it while it is empty. */
@Component({selector: 'hw-empty-state', exportAs: 'hwEmptyState', standalone: true, host: {class: 'hw-empty', '[attr.title]': 'null'}, template: `<span class="hw-empty-icon" aria-hidden="true"><ng-content select="[hwEmptyIcon]" /></span>${headingTemplate('titleLevel', '{{ title }}')}@if (description) {<p>{{ description }}</p>}<ng-content /><ng-content select="[hwEmptyAction]" />`})
export class HwEmptyStateComponent {
  @Input({required: true}) title = '';
  @Input() description = '';
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
}
