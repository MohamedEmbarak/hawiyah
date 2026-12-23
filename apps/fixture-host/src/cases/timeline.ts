// timeline: the history of a licence request with entries that are complete, current and still to come. It holds no control
// and moves nothing: an entry that is no longer the current one is written by the application.
import { Component } from '@angular/core';
import { HwTimelineComponent, type HwTimelineItem } from '@hawiyah/angular';
import { Timeline } from '@hawiyah/react';
import { Timeline as VueTimeline } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface List { name: string; label: string; items: readonly HwTimelineItem[] }
const texts = (t: FixtureContext['t']) => ({
  words: { completeLabel: t('Complete', 'مكتملة'), upcomingLabel: t('Not started', 'لم تبدأ') },
  lists: [{
    name: 'history', label: t('History of the licence request', 'سجل طلب الرخصة'), items: [
      { id: 'sent', title: t('Request sent', 'إرسال الطلب'), dateTime: '2026-10-01', dateLabel: t('1 October 2026', '1 أكتوبر 2026'), description: t('You received the reference by text message.', 'وصلك الرقم المرجعي في رسالة نصية.'), status: 'complete' },
      { id: 'checked', title: t('Documents checked by the municipality and the civil defence', 'فحص المستندات لدى البلدية والدفاع المدني'), dateTime: '2026-10-06', dateLabel: t('6 October 2026', '6 أكتوبر 2026'), status: 'complete' },
      { id: 'visit', title: t('Inspection of the premises', 'معاينة الموقع'), description: t('The inspector calls you before the visit.', 'يتصل بك المفتش قبل الزيارة.'), status: 'current' },
      { id: 'issued', title: t('Licence issued', 'إصدار الرخصة'), status: 'upcoming' },
      { id: 'paid', title: t('Fee paid', 'سداد الرسوم'), dateLabel: t('Within 30 days', 'خلال 30 يومًا'), status: 'upcoming' },
    ],
  }] satisfies List[],
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { words, lists } = texts(t), state = { complete: words.completeLabel, current: '', upcoming: words.upcomingLabel };
    const entry = ({ title, dateTime, dateLabel, description, status }: HwTimelineItem) => {
      const word = status ? state[status] : '';
      return `<li class="hw-timeline-item" data-state="${status}"${status === 'current' ? ' aria-current="step"' : ''}><h3>${title}${word && `<span class="hw-sr-only" data-hw-timeline-status> ${word}</span>`}</h3>${dateLabel ? `<time${dateTime ? ` datetime="${dateTime}"` : ''}>${dateLabel}</time>` : ''}${description ? `<p>${description}</p>` : ''}</li>`;
    };
    html(root, lists.map(({ name, label, items }) => `<div data-look="${name}"><ol class="hw-timeline" role="list" aria-label="${label}">${items.map(entry).join('')}</ol></div>`).join(''));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const { words, lists } = texts(t);
    return mountReact(root, lists.map(({ name, label, items }) => h('div', { key: name, 'data-look': name }, h(Timeline, { ...words, label, items }))));
  },
  vue(root, { t }) {
    const { words, lists } = texts(t);
    return mountVue(root, { render: () => lists.map(({ name, label, items }) => vh('div', { key: name, 'data-look': name }, [vh(VueTimeline, { ...words, label, items })])) });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-timeline',
      standalone: true,
      imports: [HwTimelineComponent],
      template: `@for (list of text.lists; track list.name) {<div [attr.data-look]="list.name"><hw-timeline [label]="list.label" [completeLabel]="text.words.completeLabel" [upcomingLabel]="text.words.upcomingLabel" [items]="list.items" /></div>}`,
    })
    class FixtureTimeline {
      text = text;
    }
    return mountAngular(root, FixtureTimeline);
  },
};

export default fixture;
