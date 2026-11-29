import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { HwContainerComponent } from '@hawiyah/angular';
import { map } from 'rxjs';
import { CodeBlockIds } from '../../content/code-block';
import { buildInfo } from '../../core/build-info';
import { HeadService, absolute } from '../../core/head';
import { PROJECT_LINKS, page } from '../../core/links';
import { LocaleService } from '../../core/locale';
import { shellTexts } from '../../i18n/shell';
import { pick } from '../../i18n/text';
import { LandingCompliance } from './compliance';
import { LandingDuo } from './duo';
import { landingTexts } from './i18n';
import { LandingInstall } from './install-chooser';
import type { LandingData } from './landing-data';
import { LandingLead } from './lead';
import { LandingPackages } from './packages';
import { LandingQuestions } from './questions';
import { LandingRotation } from './rotation';
import { INSTALL, LandingState } from './state';

/** Route <lang>/: the landing (direction C with A's install chooser), six sections in order: lead, duo, install, packages, compliance, questions. */
@Component({
  selector: 'guide-landing-page',
  imports: [HwContainerComponent, LandingCompliance, LandingDuo, LandingInstall, LandingLead, LandingPackages, LandingQuestions],
  providers: [LandingState, LandingRotation, CodeBlockIds],
  template: `<hw-container><div class="flow"><guide-landing-lead /><guide-landing-duo /><guide-landing-install [data]="data()" /><guide-landing-packages /><guide-landing-compliance /><guide-landing-questions /></div></hw-container>`,
  styleUrl: './landing-page.css',
})
export class LandingPage {
  protected readonly data = toSignal(inject(ActivatedRoute).data.pipe(map((data) => (data['landing'] as LandingData | undefined) ?? null)), {
    initialValue: null,
  });

  constructor() {
    const lang = inject(LocaleService).lang();
    const t = pick(landingTexts, lang);
    inject(HeadService).set({
      title: t.documentTitle,
      description: t.description(INSTALL.componentCount),
      page: { lang, path: '' },
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'SoftwareSourceCode',
        name: pick(shellTexts, lang).rootTitle,
        description: t.lead.statement,
        codeRepository: PROJECT_LINKS.repository,
        license: 'https://www.apache.org/licenses/LICENSE-2.0',
        version: buildInfo.pin,
        inLanguage: lang,
        url: absolute(page(lang)),
        programmingLanguage: ['TypeScript', 'JavaScript'],
      },
    });
  }
}
