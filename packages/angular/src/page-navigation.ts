import { Component, Input } from '@angular/core';
import { HwIconComponent } from './icon';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

export interface HwPageNavigationLink {
  href: string;
  /** Which page it is, such as "Previous page". */
  label: string;
  /** The title of that page. It follows `label` in the name of the link. */
  title?: string;
}
/** What a link shows after its icon. The constant stands where `link` is in scope. The space parts the two words of its name. */
const words = `<span class="hw-page-navigation-direction">{{ link.label }}</span>@if (link.title) {&ngsp;<span class="hw-page-navigation-title">{{ link.title }}</span>}`;
/** Plain links to the page before and the page after this one. Without either of them there is nothing. */
@Component({
  selector: 'hw-page-navigation', exportAs: 'hwPageNavigation', standalone: true, imports: [HwIconComponent],
  template: `@if (previous || next) {<nav class="hw-page-navigation" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">
@if (previous; as link) {<a class="hw-page-navigation-link" data-hw-previous rel="prev" [href]="link.href"><hw-icon name="arrow-left-01" />${words}</a>}
@if (next; as link) {<a class="hw-page-navigation-link" data-hw-next rel="next" [href]="link.href"><hw-icon name="arrow-right-01" />${words}</a>}</nav>}`,
})
export class HwPageNavigationComponent extends HwNamedRoot {
  /** The page before this one. The first page has none. */
  @Input() previous?: HwPageNavigationLink;
  /** The page after this one. The last page has none. */
  @Input() next?: HwPageNavigationLink;
  protected readonly texts = new HwTexts('hw-page-navigation');
}
