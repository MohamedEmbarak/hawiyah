// summary-list: the page on which a reader checks the answers of a licence request before sending it. A card with an
// action beside its title holds answers with a change link: a name, a registration number, a Latin e-mail address, a
// missing answer and a long text. A second card holds attachments, whose value is custom content (a link and a size) and
// whose rows have a link and a button; custom content is not isolated by the component, so the case puts the Latin file
// name in bdi. A list without actions stands outside a card. SummaryList has no error and no disabled part.
import { Component } from '@angular/core';
import { HwLinkDirective, HwSummaryCardComponent, HwSummaryListComponent } from '@hawiyah/angular';
import type { SummaryListItem } from '@hawiyah/core';
import { Link, SummaryCard, SummaryList } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Link as VueLink, SummaryCard as VueSummaryCard, SummaryList as VueSummaryList } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => {
  const change = (href: string) => ({ value: 'change', label: t('Change', 'تعديل'), href });
  const applicant: SummaryListItem[] = [
    { id: 'name', term: t('Full name', 'الاسم الكامل'), value: t('Sara Ali', 'سارة علي'), actions: [change('#name')] },
    { id: 'registration', term: t('Commercial registration number', 'رقم السجل التجاري'), value: '7001234567', actions: [change('#registration')] },
    { id: 'email', term: t('Email address', 'البريد الإلكتروني'), value: 'commercial.licences@business-services.example.org', actions: [change('#email')] },
    { id: 'phone', term: t('Mobile number', 'رقم الجوال'), actions: [{ value: 'add', label: t('Add', 'إضافة'), href: '#phone' }] },
    {
      id: 'activity',
      term: t('Description of the activity', 'وصف النشاط'),
      value: t(
        'A workshop that repairs and maintains small household appliances, sells their spare parts, and trains young technicians in the evening. It has a reception area, a store room and two work benches, and it serves the residents of the district six days a week.',
        'ورشة لإصلاح الأجهزة المنزلية الصغيرة وصيانتها وبيع قطع غيارها، مع تدريب الفنيين الشباب في الفترة المسائية. تضم الورشة منطقة استقبال ومستودعًا وطاولتي عمل، وتخدم سكان الحي ستة أيام في الأسبوع.',
      ),
      actions: [change('#activity')],
    },
  ];
  const files: SummaryListItem[] = [
    { id: 'lease', term: t('Lease contract', 'عقد الإيجار'), value: 'lease-contract-2026.pdf', actions: [{ value: 'replace', label: t('Replace', 'استبدال'), href: '#lease' }, { value: 'remove', label: t('Remove', 'حذف') }] },
    { id: 'plan', term: t('Site plan', 'مخطط الموقع'), value: 'site-plan.pdf', actions: [{ value: 'replace', label: t('Replace', 'استبدال'), href: '#plan' }, { value: 'remove', label: t('Remove', 'حذف') }] },
  ];
  const request: SummaryListItem[] = [
    { id: 'service', term: t('Service', 'الخدمة'), value: t('Issue a commercial licence', 'إصدار رخصة تجارية') },
    { id: 'fee', term: t('Fee', 'الرسوم'), value: t('500 riyals', '500 ريال') },
    { id: 'duration', term: t('Duration', 'مدة التنفيذ'), value: t('Three working days', 'ثلاثة أيام عمل') },
  ];
  return {
    applicantTitle: t('Applicant and business', 'بيانات مقدم الطلب والمنشأة'),
    applicantAction: t('Change all', 'تعديل الكل'),
    applicantActionName: t('Change all applicant answers', 'تعديل الكل في بيانات مقدم الطلب والمنشأة'),
    filesTitle: t('Attachments', 'المرفقات'),
    missingMessage: t('Not provided', 'لم تُدخل'),
    size: t('PDF, 1.2 MB', '1.2 ميجابايت، PDF'),
    getActionLabel: (action: { label: string }, item: { term: string }) => `${action.label} ${t(item.term.toLowerCase(), item.term)}`,
    applicant,
    files,
    request,
  };
};
type Texts = ReturnType<typeof texts>;

const row = (text: Texts, item: SummaryListItem, value: string) =>
  `<div class="hw-summary-row" data-hw-item="${item.id}"><dt class="hw-summary-term">${item.term}</dt>${item.value ? `<dd class="hw-summary-value">${value}</dd>` : `<dd class="hw-summary-value" data-missing="true">${text.missingMessage}</dd>`}${item.actions ? `<dd class="hw-summary-actions">${item.actions.map((action) => (action.href ? `<a class="hw-link" href="${action.href}" aria-label="${text.getActionLabel(action, item)}">${action.label}</a>` : `<button type="button" class="hw-button" data-variant="link" data-hw-action="${action.value}" aria-label="${text.getActionLabel(action, item)}">${action.label}</button>`)).join('')}</dd>` : ''}</div>`;
const plain = (item: SummaryListItem) => `<bdi>${item.value}</bdi>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(
      root,
      `<div class="hw-stack">
        <section class="hw-card hw-summary-card" aria-labelledby="vanilla-applicant-title">
          <div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="vanilla-applicant-title">${text.applicantTitle}</h3><div class="hw-summary-card-actions"><a class="hw-link" href="#applicant" aria-label="${text.applicantActionName}">${text.applicantAction}</a></div></div>
          <dl class="hw-summary-list">${text.applicant.map((item) => row(text, item, plain(item))).join('')}</dl>
        </section>
        <section class="hw-card hw-summary-card" aria-labelledby="vanilla-files-title">
          <div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="vanilla-files-title">${text.filesTitle}</h3></div>
          <dl class="hw-summary-list" data-hw="summary-list">${text.files.map((item) => row(text, item, `<a class="hw-link" href="#file-${item.id}"><bdi>${item.value}</bdi></a> <small>${text.size}</small>`)).join('')}</dl>
        </section>
        <dl class="hw-summary-list">${text.request.map((item) => row(text, item, plain(item))).join('')}</dl>
      </div>`,
    );
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    const { missingMessage, getActionLabel } = text;
    const files = text.files.map((item) => ({ ...item, value: [h(Link, { key: 'file', href: `#file-${item.id}` }, h('bdi', null, item.value)), ' ', h('small', { key: 'size' }, text.size)] }));
    return mountReact(
      root,
      h(
        'div',
        { className: 'hw-stack' },
        h(SummaryCard, { title: text.applicantTitle, actions: h(Link, { href: '#applicant', 'aria-label': text.applicantActionName }, text.applicantAction) }, h(SummaryList, { items: text.applicant, missingMessage, getActionLabel })),
        h(SummaryCard, { title: text.filesTitle }, h(SummaryList, { items: files, missingMessage, getActionLabel, onAction: () => undefined })),
        h(SummaryList, { items: text.request, missingMessage }),
      ),
    );
  },
  vue(root, { t }) {
    const text = texts(t);
    const { missingMessage, getActionLabel } = text;
    return mountVue(root, {
      render: () =>
        vh('div', { class: 'hw-stack' }, [
          vh(VueSummaryCard, { title: text.applicantTitle }, {
            actions: () => vh(VueLink, { href: '#applicant', 'aria-label': text.applicantActionName }, () => text.applicantAction),
            default: () => vh(VueSummaryList, { items: text.applicant, missingMessage, getActionLabel }),
          }),
          vh(VueSummaryCard, { title: text.filesTitle }, () =>
            vh(VueSummaryList, { items: text.files, missingMessage, getActionLabel, onAction: () => undefined }, {
              value: ({ item }: { item: SummaryListItem }) => [vh(VueLink, { href: `#file-${item.id}` }, () => vh('bdi', item.value)), ' ', vh('small', text.size)],
            }),
          ),
          vh(VueSummaryList, { items: text.request, missingMessage }),
        ]),
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-summary-list',
      standalone: true,
      imports: [HwLinkDirective, HwSummaryCardComponent, HwSummaryListComponent],
      template: `<div class="hw-stack">
        <hw-summary-card [title]="text.applicantTitle">
          <a hwLink hwSummaryCardActions href="#applicant" [attr.aria-label]="text.applicantActionName">{{ text.applicantAction }}</a>
          <hw-summary-list [items]="text.applicant" [missingMessage]="text.missingMessage" [getActionLabel]="text.getActionLabel" />
        </hw-summary-card>
        <hw-summary-card [title]="text.filesTitle">
          <ng-template #file let-item><a hwLink [href]="'#file-' + item.id"><bdi>{{ item.value }}</bdi></a>&ngsp;<small>{{ text.size }}</small></ng-template>
          <hw-summary-list [items]="text.files" [missingMessage]="text.missingMessage" [getActionLabel]="text.getActionLabel" [valueTemplate]="file" (action)="act()" />
        </hw-summary-card>
        <hw-summary-list [items]="text.request" [missingMessage]="text.missingMessage" />
      </div>`,
    })
    class FixtureSummaryList {
      text = text;
      act() {}
    }
    return mountAngular(root, FixtureSummaryList);
  },
};

export default fixture;
