import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../core/locale';
import { shellTexts } from '../i18n/shell';
import { pick } from '../i18n/text';

/**
 * The NIC attribution line, projected into the portal header as [hwPortalNotice].
 *
 * One line at every width (attribution-line.css): the logo and the longest visible
 * form that fits on one line, chosen by layout. The full sentence is the accessible
 * text, once, in a visually hidden span; the visible forms are in an aria-hidden
 * wrapper.
 */
@Component({
  selector: 'guide-attribution',
  template: `<p class="attribution"><img class="nic-logo" src="assets/nic-logo.webp" alt="" width="136" height="150" decoding="async"><span class="hw-type" data-scale="body-sm"><span class="hw-sr-only">{{ t().attribution }}</span><span class="forms" aria-hidden="true"><span class="form fit full"><span class="mark"></span><span>{{ t().attribution }}</span></span><span class="form fit short"><span class="mark"></span><span>{{ t().attributionShort }}</span></span><span class="form name">{{ t().attributionName }}</span></span></span></p>`,
  styleUrls: ['./attribution-line.css', './attribution.css'],
})
export class Attribution {
  private readonly locale = inject(LocaleService);
  protected readonly t = computed(() => pick(shellTexts, this.locale.lang()));
}
