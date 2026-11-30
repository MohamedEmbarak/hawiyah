import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { shellTexts } from '../i18n/shell';

/**
 * The bilingual shell of the root and 404 documents: the attribution in both
 * languages and main. One logo beside two lines, Arabic then English, each the full
 * sentence on one line at every width (attribution-line.css).
 */
@Component({
  selector: 'guide-minimal-shell',
  imports: [RouterOutlet],
  template: `<div class="minimal"><div class="attribution"><img class="nic-logo" src="assets/nic-logo.webp" alt="" width="136" height="150" decoding="async"><div class="lines">@for (line of lines; track line.lang) {<p [attr.lang]="line.lang" [attr.dir]="line.dir" class="hw-type" data-scale="body-sm"><span class="fit"><span class="text">{{ line.texts.attribution }}</span></span></p>}</div></div><main id="main" tabindex="-1"><router-outlet /></main></div>`,
  styleUrls: ['./attribution-line.css', './minimal-shell.css'],
})
export class MinimalShell {
  protected readonly lines = [
    { lang: 'ar', dir: 'rtl', texts: shellTexts.ar },
    { lang: 'en', dir: 'ltr', texts: shellTexts.en },
  ] as const;
}
