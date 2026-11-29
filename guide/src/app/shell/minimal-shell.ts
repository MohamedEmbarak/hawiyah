import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { shellTexts } from '../i18n/shell';

/**
 * The bilingual shell of the root and 404 documents: the attribution in both
 * languages and main. One logo beside two lines, Arabic then English, each one line at
 * every width with the longest form that fits (attribution-line.css). Both lines show
 * the same form: each form that is tested for fit also holds the other language's text,
 * hidden, so a form fits only when it fits in both languages. Each full sentence is the
 * accessible text of its line, once.
 */
@Component({
  selector: 'guide-minimal-shell',
  imports: [RouterOutlet],
  template: `<div class="minimal"><div class="attribution"><img class="nic-logo" src="assets/nic-logo.webp" alt="" width="136" height="150" decoding="async"><div class="lines">@for (line of lines; track line.lang) {<p [attr.lang]="line.lang" [attr.dir]="line.dir" class="hw-type" data-scale="body-sm"><span class="hw-sr-only">{{ line.texts.attribution }}</span><span class="forms" aria-hidden="true"><span class="form fit full"><span class="mark"></span><span class="pair"><span>{{ line.texts.attribution }}</span><span class="twin" [attr.lang]="line.twin.lang" [attr.dir]="line.twin.dir">{{ line.twin.texts.attribution }}</span></span></span><span class="form fit short"><span class="mark"></span><span class="pair"><span>{{ line.texts.attributionShort }}</span><span class="twin" [attr.lang]="line.twin.lang" [attr.dir]="line.twin.dir">{{ line.twin.texts.attributionShort }}</span></span></span><span class="form name">{{ line.texts.attributionName }}</span></span></p>}</div></div><main id="main" tabindex="-1"><router-outlet /></main></div>`,
  styleUrls: ['./attribution-line.css', './minimal-shell.css'],
})
export class MinimalShell {
  private static readonly ar = { lang: 'ar', dir: 'rtl', texts: shellTexts.ar } as const;
  private static readonly en = { lang: 'en', dir: 'ltr', texts: shellTexts.en } as const;

  /** Each line with its twin: the same forms in the other language (minimal-shell.css). */
  protected readonly lines = [
    { ...MinimalShell.ar, twin: MinimalShell.en },
    { ...MinimalShell.en, twin: MinimalShell.ar },
  ] as const;
}
