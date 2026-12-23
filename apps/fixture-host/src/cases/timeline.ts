// timeline: the history of a licence request with entries that are complete, current and still to come; the same request with
// icons, results in colour and who did what, in both sizes; and entries with a tone in a list without icons. It holds no
// control and moves nothing: an entry that is no longer the current one is written by the application.
import { Component } from '@angular/core';
import { HwTimelineComponent, type HwTimelineItem } from '@hawiyah/angular';
import { Timeline } from '@hawiyah/react';
import { Timeline as VueTimeline } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface List { name: string; label: string; size?: 'sm'; items: readonly HwTimelineItem[] }
const texts = (t: FixtureContext['t']) => {
  const handling: HwTimelineItem[] = [
    { id: 'sent', title: t('Request sent', 'إرسال الطلب'), icon: 'upload-01', byline: t('Sara Alharbi', 'سارة الحربي'), dateTime: '2026-10-01', dateLabel: t('1 October 2026', '1 أكتوبر 2026'), description: t('You received the reference by text message.', 'وصلك الرقم المرجعي في رسالة نصية.'), status: 'complete' },
    { id: 'returned', title: t('Returned for correction', 'إعادة الطلب للتصحيح'), icon: 'cancel-circle', tone: 'danger', statusLabel: t('Papers missing', 'مستندات ناقصة'), byline: t('Licensing office of the municipality', 'مكتب التراخيص في البلدية'), dateTime: '2026-10-06', dateLabel: t('6 October 2026', '6 أكتوبر 2026'), status: 'complete' },
    { id: 'again', title: t('Sent again', 'إعادة الإرسال'), icon: 'checkmark-circle-02', tone: 'success', statusLabel: t('Accepted', 'مقبول'), dateTime: '2026-10-08', dateLabel: t('8 October 2026', '8 أكتوبر 2026'), status: 'complete' },
    { id: 'visit', title: t('Inspection of the premises', 'معاينة الموقع'), icon: 'search-01', statusLabel: t('Since yesterday', 'منذ أمس'), byline: t('Fahad Alotaibi', 'فهد العتيبي'), description: t('The inspector calls you before the visit.', 'يتصل بك المفتش قبل الزيارة.'), status: 'current' },
    { id: 'note', title: t('Note of the office', 'ملاحظة المكتب') },
    { id: 'issued', title: t('Licence issued', 'إصدار الرخصة'), icon: 'certificate-01', status: 'upcoming' },
  ];
  return {
    words: { completeLabel: t('Complete', 'مكتملة'), upcomingLabel: t('Not started', 'لم تبدأ') },
    lists: [{
      name: 'history', label: t('History of the licence request', 'سجل طلب الرخصة'), items: [
        { id: 'sent', title: t('Request sent', 'إرسال الطلب'), dateTime: '2026-10-01', dateLabel: t('1 October 2026', '1 أكتوبر 2026'), description: t('You received the reference by text message.', 'وصلك الرقم المرجعي في رسالة نصية.'), status: 'complete' },
        { id: 'checked', title: t('Documents checked by the municipality and the civil defence', 'فحص المستندات لدى البلدية والدفاع المدني'), dateTime: '2026-10-06', dateLabel: t('6 October 2026', '6 أكتوبر 2026'), status: 'complete' },
        { id: 'visit', title: t('Inspection of the premises', 'معاينة الموقع'), description: t('The inspector calls you before the visit.', 'يتصل بك المفتش قبل الزيارة.'), status: 'current' },
        { id: 'issued', title: t('Licence issued', 'إصدار الرخصة'), status: 'upcoming' },
        { id: 'paid', title: t('Fee paid', 'سداد الرسوم'), dateLabel: t('Within 30 days', 'خلال 30 يومًا'), status: 'upcoming' },
      ],
    }, { name: 'handling', label: t('Handling of the request', 'معالجة الطلب'), items: handling }, { name: 'small', label: t('Handling, in short', 'معالجة الطلب باختصار'), size: 'sm', items: handling }, {
      name: 'toned', label: t('Results of the checks', 'نتائج الفحص'), items: [
        { id: 'plan', title: t('Plan', 'المخطط'), tone: 'success', statusLabel: t('Accepted', 'مقبول'), status: 'complete' },
        { id: 'lease', title: t('Lease', 'عقد الإيجار'), tone: 'danger', statusLabel: t('Rejected', 'مرفوض'), status: 'complete' },
        { id: 'photos', title: t('Photos', 'الصور'), tone: 'warning', statusLabel: t('Three days left', 'بقيت ثلاثة أيام'), status: 'current' },
        { id: 'letter', title: t('Letter', 'الخطاب'), tone: 'info', statusLabel: t('By text message', 'برسالة نصية') },
        { id: 'fee', title: t('Fee', 'الرسوم'), status: 'upcoming' },
      ],
    }] satisfies List[] as List[],
  };
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { words, lists } = texts(t), state = { complete: words.completeLabel, current: '', upcoming: words.upcomingLabel };
    const entry = ({ title, dateTime, dateLabel, description, status, icon, tone, statusLabel, byline }: HwTimelineItem, icons: boolean) => {
      const word = statusLabel ?? (status ? state[status] : ''), said = statusLabel && tone ? ` <span class="hw-badge" data-tone="${tone}">${statusLabel}</span>` : word && `<span class="hw-sr-only" data-hw-timeline-status> ${word}</span>`;
      const marker = icons || tone ? `<span class="hw-timeline-marker"${tone ? ` data-tone="${tone}"` : ''} aria-hidden="true">${icon ? `<span class="hw-icon" data-icon="${icon}" aria-hidden="true"></span>` : ''}</span>` : '';
      return `<li class="hw-timeline-item"${status ? ` data-state="${status}"` : ''}${status === 'current' ? ' aria-current="step"' : ''}>${marker}<h3>${title}${said}</h3>${byline ? `<span class="hw-timeline-byline">${byline}</span> ` : ''}${dateLabel ? `<time${dateTime ? ` datetime="${dateTime}"` : ''}>${dateLabel}</time>` : ''}${description ? `<p>${description}</p>` : ''}</li>`;
    };
    html(root, lists.map(({ name, label, size, items }) => { const icons = items.some(({ icon }) => icon); return `<div data-look="${name}" style="margin-block-end:32px"><ol class="hw-timeline" role="list" aria-label="${label}"${size ? ` data-size="${size}"` : ''}${icons ? ' data-markers="icon"' : ''}>${items.map((item) => entry(item, icons)).join('')}</ol></div>`; }).join(''));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const { words, lists } = texts(t);
    return mountReact(root, lists.map(({ name, ...list }) => h('div', { key: name, 'data-look': name, style: { marginBlockEnd: 32 } }, h(Timeline, { ...words, ...list }))));
  },
  vue(root, { t }) {
    const { words, lists } = texts(t);
    return mountVue(root, { render: () => lists.map(({ name, ...list }) => vh('div', { key: name, 'data-look': name, style: 'margin-block-end:32px' }, [vh(VueTimeline, { ...words, ...list })])) });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-timeline',
      standalone: true,
      imports: [HwTimelineComponent],
      template: `@for (list of text.lists; track list.name) {<div [attr.data-look]="list.name" style="margin-block-end:32px"><hw-timeline [label]="list.label" [size]="list.size" [completeLabel]="text.words.completeLabel" [upcomingLabel]="text.words.upcomingLabel" [items]="list.items" /></div>}`,
    })
    class FixtureTimeline {
      text = text;
    }
    return mountAngular(root, FixtureTimeline);
  },
};

export default fixture;
