import { Component, inject } from '@angular/core';
import { HwLinkDirective } from '@hawiyah/angular';
import { documentTitle, HeadService } from '../core/head';
import { LocaleService } from '../core/locale';
import { shellTexts } from '../i18n/shell';
import { DEFAULT_LANG } from '../i18n/text';
import { Wordmark } from '../shell/wordmark';

/**
 * The bilingual not-found page: prerendered at route 404 and moved to 404.html,
 * which GitHub Pages serves for every missing path; also the client route '**'.
 * The wordmark links to the home page of the default language; each language has
 * its own list of destinations.
 */
@Component({
  selector: 'guide-not-found-page',
  imports: [HwLinkDirective, Wordmark],
  template: `<div class="not-found"><a class="home" href="ar/" hreflang="ar" [attr.aria-label]="ar.brandLabel"><guide-wordmark /></a><h1 tabindex="-1"><span lang="ar" dir="rtl">{{ ar.notFoundTitle }}</span><span aria-hidden="true"> · </span><span lang="en" dir="ltr">{{ en.notFoundTitle }}</span></h1><p lang="ar" dir="rtl">{{ ar.notFoundBody }}</p><p lang="en" dir="ltr">{{ en.notFoundBody }}</p>@for (list of lists; track list.lang) {<ul class="destinations" [attr.lang]="list.lang" [attr.dir]="list.dir"><li><a hwLink [href]="list.lang + '/'" [attr.hreflang]="list.lang" [attr.lang]="list.lang" [attr.dir]="list.dir">{{ list.texts.notFoundHome }}</a></li><li><a hwLink [href]="list.lang + '/components/'" [attr.hreflang]="list.lang" [attr.lang]="list.lang" [attr.dir]="list.dir">{{ list.texts.notFoundComponents }}</a></li></ul>}</div>`,
  styleUrl: './not-found-page.css',
})
export class NotFoundPage {
  protected readonly ar = shellTexts.ar;
  protected readonly en = shellTexts.en;
  /** One list per language, the default language first: the guide home page, then the components. */
  protected readonly lists = [
    { lang: 'ar', dir: 'rtl', texts: shellTexts.ar },
    { lang: 'en', dir: 'ltr', texts: shellTexts.en },
  ] as const;

  constructor() {
    inject(LocaleService).apply(DEFAULT_LANG);
    inject(HeadService).set({ title: documentTitle(this.ar.notFoundTitle, this.en.notFoundTitle, this.ar.rootTitle, this.en.rootTitle) });
  }
}
