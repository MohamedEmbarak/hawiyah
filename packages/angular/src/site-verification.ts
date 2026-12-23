import {booleanAttribute,Component,Input,Output,EventEmitter} from '@angular/core';
import type {HeadingLevel} from '@hawiyah/core';
import {normalizeHeadingLevel} from '@hawiyah/core/internal';
import {headingTemplate} from './heading-template';
import {HwIconComponent} from './icon';
import {HwTexts} from './text';

@Component({selector:'hw-site-verification', exportAs: 'hwSiteVerification',standalone:true,imports:[HwIconComponent],template:`
  <aside class="hw-site-verification" [attr.aria-label]="texts.need('label', label)">
    <details [open]="open" (toggle)="toggled($event)">
      <summary><span class="hw-verification-mark"><ng-content select="[hwVerificationMark]" /></span><span>{{texts.need('label', label)}}</span><span class="hw-verification-toggle">{{texts.need('detailsLabel', detailsLabel)}}<hw-icon name="arrow-down-01" /></span></summary>
      <div class="hw-verification-content"><div class="hw-verification-checks">
        @if(domain){<section><hw-icon name="link-04" /><div>${headingTemplate('titleLevel',"{{texts.need('domainLabel', domainLabel, 'domain is set')}} <bdi>{{domain}}</bdi>")}<p>{{texts.need('domainDescription', domainDescription, 'domain is set')}}</p></div></section>}
        <section><hw-icon name="lock-password" /><div>${headingTemplate('titleLevel',"{{texts.need('httpsLabel', httpsLabel)}}")}<p>{{texts.need('httpsDescription', httpsDescription)}}</p></div></section>
      </div>
      @if(registrationHref){<p class="hw-verification-registration"><a [href]="registrationHref" [attr.target]="registrationExternal ? '_blank' : null" [attr.rel]="registrationExternal ? 'noopener noreferrer' : null">{{texts.need('registrationLabel', registrationLabel, 'registrationHref is set')}} @if(registrationNumber){<bdi>{{registrationNumber}}</bdi>}@if(registrationExternal){@if(texts.need('externalLabel', externalLabel, 'registrationHref is set and registrationExternal is on'); as external){<span class="hw-sr-only"> {{external}}</span>}}</a></p>}
      <ng-content />
      </div>
    </details>
    <div class="hw-verification-actions"><ng-content select="[hwVerificationActions]" /></div>
  </aside>`})
/** Content marked hwVerificationActions renders beside the stamp, after the disclosure, and stays visible while it is closed:
 * secondary elements such as a share link or a link to accessibility tools, at most two. The stylesheet hides the region
 * while nothing is projected. */
export class HwSiteVerificationComponent {
  /** Every text is supplied by the application; httpsLabel includes the protocol name. */
  @Input({required:true}) label=''; @Input({required:true}) detailsLabel='';
  /** domainLabel and domainDescription are required when domain is set. */
  @Input() domain=''; @Input() domainLabel=''; @Input() domainDescription='';
  @Input({required:true}) httpsLabel=''; @Input({required:true}) httpsDescription='';
  /** registrationLabel is required when registrationHref is set, externalLabel when the link is also external. */
  @Input() registrationHref=''; @Input() registrationLabel=''; @Input() registrationNumber='';
  @Input({transform:booleanAttribute}) registrationExternal=true; @Input() externalLabel='';
  /** Level of the two check headings, 1 to 6. */
  @Input() headingLevel:HeadingLevel=2;
  protected get titleLevel(){return normalizeHeadingLevel(this.headingLevel,2);}
  protected readonly texts=new HwTexts('hw-site-verification');
  @Input({transform:booleanAttribute}) open=false; @Output() readonly openChange=new EventEmitter<boolean>();
  protected toggled(event:Event){const next=(event.currentTarget as HTMLDetailsElement).open;if(next!==this.open){this.open=next;this.openChange.emit(next);}}
}
