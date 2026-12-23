// service-details: the page of one service, in four looks. "full" has steps with and without a title, requirements, three
// documents (a file with its size and a note, a name without a file, a long name with a file), further content, and the card
// with the facts, the contact, a link to the questions and the main action. "steps" has steps alone, so there is no card
// beside them. "facts" has the card alone. "today" is the service of before: facts, requirements and the action in a footer.
import { Component } from '@angular/core';
import { HwButtonDirective, HwLinkDirective, HwServiceDetailsComponent } from '@hawiyah/angular';
import { Button, Link, ServiceDetails } from '@hawiyah/react';
import { Button as VueButton, Link as VueLink, ServiceDetails as VueServiceDetails } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  title: t('Building permit', 'رخصة بناء'),
  description: t('Ask for the permit of a building, follow the request and renew the permit when it ends.', 'اطلب رخصة بناء وتابع الطلب وجدّد الرخصة عند انتهائها.'),
  metadata: [
    { term: t('Duration', 'مدة الخدمة'), description: t('5 working days', '5 أيام عمل') },
    { term: t('Fee', 'الرسوم'), description: t('300 riyals', '300 ريال') },
    { term: t('Channels', 'قنوات الخدمة'), description: t('Website and application', 'الموقع والتطبيق') },
  ],
  metadataLabel: t('Service details', 'تفاصيل الخدمة'),
  stepsLabel: t('Steps', 'الخطوات'),
  steps: [
    t('Fill in the form of the request.', 'املأ نموذج الطلب.'),
    { id: 'pay', title: t('Pay the fee', 'ادفع الرسوم'), content: t('Pay within three days, or the request ends. The fee follows the area of the building and the number of its floors.', 'ادفع خلال ثلاثة أيام وإلا انتهى الطلب. تُحسب الرسوم حسب مساحة البناء وعدد أدواره.') },
    { id: 'follow', title: t('Follow the review', 'تابع المراجعة'), content: t('A message tells you about every change.', 'تصلك رسالة عند كل تغيير.') },
  ],
  requirementsLabel: t('Requirements', 'المتطلبات'),
  requirements: [t('The owner is older than 18 years.', 'ألا يقل عمر المالك عن 18 سنة.'), t('The land has a deed.', 'وجود صك للأرض.')],
  documentsLabel: t('Required documents', 'المستندات المطلوبة'),
  documents: [
    { id: 'form', label: t('Application form', 'نموذج الطلب'), href: '#form', meta: 'PDF, 240 KB', description: t('Signed by the owner.', 'موقّع من المالك.') },
    { id: 'deed', label: t('Copy of the deed', 'صورة الصك'), description: t('Both sides.', 'الوجهان.') },
    { id: 'plan', label: t('Plan of the building with all its floors and the outside spaces, signed by an engineer of the municipality', 'مخطط البناء بجميع أدواره ومساحاته الخارجية موقّعًا من مهندس معتمد لدى الأمانة'), href: '#plan' },
  ],
  more: t('The permit ends after three years.', 'تنتهي الرخصة بعد ثلاث سنوات.'),
  contact: t('Call 19900 from Sunday to Thursday.', 'اتصل على 19900 من الأحد إلى الخميس.'),
  faq: t('Frequently asked questions', 'الأسئلة الشائعة'),
  action: t('Start the service', 'ابدأ الخدمة'),
});
type Texts = ReturnType<typeof texts>;

const icon = (name: string) => `<span class="hw-icon" data-icon="${name}" aria-hidden="true"></span>`;
const header = (text: Texts, lead = true) => `<header><h2>${text.title}</h2>${lead ? `<p>${text.description}</p>` : ''}</header>`;
const facts = (text: Texts) => `<dl class="hw-description-list">${text.metadata.map((fact) => `<div><dt>${fact.term}</dt><dd>${fact.description}</dd></div>`).join('')}</dl>`;
const steps = (text: Texts) => `<section><h3>${text.stepsLabel}</h3><ol class="hw-service-steps" role="list">${text.steps.map((step) => typeof step === 'string' ? `<li>${step}</li>` : `<li><div class="hw-service-step-title">${step.title}</div><div>${step.content}</div></li>`).join('')}</ol></section>`;
const requirements = (text: Texts) => `<section><h3>${text.requirementsLabel}</h3><ul>${text.requirements.map((item) => `<li>${item}</li>`).join('')}</ul></section>`;
const documents = (text: Texts) => `<section><h3>${text.documentsLabel}</h3><ul class="hw-service-documents" role="list">${text.documents.map((item) => `<li>${item.href ? `<a class="hw-link" href="${item.href}"${item.meta ? ` aria-describedby="vanilla-${item.id}"` : ''}>${icon('download-01')}${item.label}</a>` : `${icon('file-01')}${item.label}`}${item.meta ? ` <bdi class="hw-service-document-meta" id="vanilla-${item.id}">${item.meta}</bdi>` : ''}${item.description ? `<div class="hw-service-document-description">${item.description}</div>` : ''}</li>`).join('')}</ul></section>`;
const action = (text: Texts) => `<button type="button" class="hw-button" data-variant="primary" data-size="md">${text.action}</button>`;
const columns = (text: Texts, main: string, aside: string, lead = true) => `<article class="hw-service-details" data-layout="columns">${header(text, lead)}<div class="hw-service-layout"><div class="hw-service-main">${main}</div>${aside}</div></article>`;
const card = (text: Texts, name: string, more = '') => `<aside class="hw-service-aside" aria-labelledby="vanilla-${name}"><h3 id="vanilla-${name}">${text.metadataLabel}</h3>${facts(text)}${more}</aside>`;
const look = (name: string, content: string) => `<div data-look="${name}">${content}</div>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, `<div style="display: grid; gap: 48px">${[
      look('full', columns(text, `${steps(text)}${requirements(text)}${documents(text)}<p style="margin: 0">${text.more}</p>`, card(text, 'full', `<p>${text.contact}</p><a class="hw-link" href="#faq">${text.faq}</a>${action(text)}`))),
      look('steps', columns(text, steps(text), '', false)),
      look('facts', columns(text, '', card(text, 'facts'), false)),
      look('today', `<article class="hw-service-details">${header(text)}${facts(text)}${requirements(text)}<footer>${action(text)}</footer></article>`),
    ].join('')}</div>`);
    return () => undefined;
  },
  react(root, { t }) {
    const { more, contact, faq, action: label, ...text } = texts(t), start = h(Button, { type: 'button' }, label);
    const { title, description, steps: list, stepsLabel, metadata, metadataLabel } = text;
    return mountReact(root, h('div', { style: { display: 'grid', gap: 48 } },
      h('div', { 'data-look': 'full' }, h(ServiceDetails, { ...text, contact: h('p', null, contact), faq: h(Link, { href: '#faq' }, faq), action: start }, h('p', { style: { margin: 0 } }, more))),
      h('div', { 'data-look': 'steps' }, h(ServiceDetails, { title, steps: list, stepsLabel })),
      h('div', { 'data-look': 'facts' }, h(ServiceDetails, { title, metadata, metadataLabel })),
      h('div', { 'data-look': 'today' }, h(ServiceDetails, { title, description, metadata, requirements: text.requirements, requirementsLabel: text.requirementsLabel, action: start }))));
  },
  vue(root, { t }) {
    const { more, contact, faq, action: label, ...text } = texts(t), start = () => vh(VueButton, { type: 'button' }, () => label);
    const { title, description, steps: list, stepsLabel, metadata, metadataLabel } = text;
    return mountVue(root, { render: () => vh('div', { style: { display: 'grid', gap: '48px' } }, [
      vh('div', { 'data-look': 'full' }, vh(VueServiceDetails, text, { default: () => vh('p', { style: { margin: 0 } }, more), contact: () => vh('p', contact), faq: () => vh(VueLink, { href: '#faq' }, () => faq), action: start })),
      vh('div', { 'data-look': 'steps' }, vh(VueServiceDetails, { title, steps: list, stepsLabel })),
      vh('div', { 'data-look': 'facts' }, vh(VueServiceDetails, { title, metadata, metadataLabel })),
      vh('div', { 'data-look': 'today' }, vh(VueServiceDetails, { title, description, metadata, requirements: text.requirements, requirementsLabel: text.requirementsLabel }, { action: start })),
    ]) });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-service-details',
      standalone: true,
      imports: [HwButtonDirective, HwLinkDirective, HwServiceDetailsComponent],
      template: `<div style="display: grid; gap: 48px">
        <div data-look="full"><hw-service-details [title]="text.title" [description]="text.description" [steps]="text.steps" [stepsLabel]="text.stepsLabel" [requirements]="text.requirements" [requirementsLabel]="text.requirementsLabel" [documents]="text.documents" [documentsLabel]="text.documentsLabel" [metadata]="text.metadata" [metadataLabel]="text.metadataLabel">
          <p style="margin: 0">{{ text.more }}</p><p hwServiceContact>{{ text.contact }}</p><a hwServiceFaq hwLink href="#faq">{{ text.faq }}</a><button hwServiceAction hwButton type="button">{{ text.action }}</button>
        </hw-service-details></div>
        <div data-look="steps"><hw-service-details [title]="text.title" [steps]="text.steps" [stepsLabel]="text.stepsLabel" /></div>
        <div data-look="facts"><hw-service-details [title]="text.title" [metadata]="text.metadata" [metadataLabel]="text.metadataLabel" /></div>
        <div data-look="today"><hw-service-details [title]="text.title" [description]="text.description" [metadata]="text.metadata" [requirements]="text.requirements" [requirementsLabel]="text.requirementsLabel"><button hwServiceAction hwButton type="button">{{ text.action }}</button></hw-service-details></div>
      </div>`,
    })
    class FixtureServiceDetails {
      text = texts(t);
    }
    return mountAngular(root, FixtureServiceDetails);
  },
};

export default fixture;
