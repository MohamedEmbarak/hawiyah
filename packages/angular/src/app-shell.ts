import { Component, Input } from '@angular/core';
import { bindAngularFragmentLinks } from './fragment-links';
import { HwTexts } from './text';
import { HwLayout } from './layout';

/** Three regions are always rendered and the stylesheet hides an empty one: projection cannot be detected.
 * The banner and contentinfo landmarks come from what the application projects. */
@Component({selector: 'hw-app-shell', exportAs: 'hwAppShell', standalone: true, host: {class: 'hw-app-shell', '[style]': 'styles'}, template: `<a class="hw-skip-link" [attr.href]="fragment(mainId)">{{ texts.need('skipLabel', skipLabel) }}</a><div class="hw-app-shell-header"><ng-content select="[hwShellHeader]" /></div><aside class="hw-app-shell-sidebar"><ng-content select="[hwShellSidebar]" /></aside><main class="hw-app-shell-main" [id]="mainId" tabindex="-1"><ng-content /></main><div class="hw-app-shell-footer"><ng-content select="[hwShellFooter]" /></div>`})
export class HwAppShellComponent extends HwLayout {
  @Input() mainId = 'main-content';
  /** Visible text of the skip link, which is always rendered. */
  @Input() skipLabel = '';
  /** The side of the sidebar; `start` without it. */
  @Input() side?: 'start' | 'end';
  protected readonly texts = new HwTexts('hw-app-shell');
  constructor() { super(); bindAngularFragmentLinks(':scope > a.hw-skip-link'); }
  protected fragment(id: string): string { return `#${encodeURIComponent(id)}`; }
}
