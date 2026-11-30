import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../core/locale';
import { shellTexts } from '../i18n/shell';
import { pick } from '../i18n/text';

/**
 * The NIC attribution line, projected into the portal header as [hwPortalNotice].
 *
 * The full sentence on one line at every width (attribution-line.css): its font size
 * shrinks with the width of the line, so it fits without being shortened.
 */
@Component({
  selector: 'guide-attribution',
  template: `<p class="attribution"><img class="nic-logo" src="assets/nic-logo.webp" alt="" width="136" height="150" decoding="async"><span class="hw-type" data-scale="body-sm"><span class="fit"><span class="text">{{ t().attribution }}</span></span></span></p>`,
  styleUrls: ['./attribution-line.css', './attribution.css'],
})
export class Attribution {
  private readonly locale = inject(LocaleService);
  protected readonly t = computed(() => pick(shellTexts, this.locale.lang()));
}
