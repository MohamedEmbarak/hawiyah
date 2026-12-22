// step-progress-views: the views, tones and states of StepProgress that exclude the responsive one. Four instances with
// the same five steps: the ring alone in the primary tone at the second step, the ring alone in the neutral tone with
// every step complete and the digits of the page, the list alone in the primary tone at the second step with a long
// description, and the list alone in the neutral tone before the first step.
import { Component } from '@angular/core';
import { HwStepProgressComponent, type HwStepItem } from '@hawiyah/angular';
import { StepProgress } from '@hawiyah/react';
import { createStepProgress } from '@hawiyah/vanilla';
import { StepProgress as VueStepProgress } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t, lang }: Pick<FixtureContext, 't' | 'lang'>) => {
  const digits = new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en', { useGrouping: false });
  const formatValue = (value: number) => digits.format(value);
  const items: HwStepItem[] = [
    { value: 'applicant', label: t('Applicant details', 'بيانات مقدم الطلب'), description: t('Name and contact information', 'الاسم وبيانات التواصل') },
    {
      value: 'documents',
      label: t('Documents', 'المستندات'),
      description: t('The lease contract, the site plan and the approval of the civil defence, each as one PDF file', 'عقد الإيجار ومخطط الموقع وموافقة الدفاع المدني، كل منها في ملف PDF واحد'),
    },
    { value: 'review', label: t('Review of the answers and of the attachments', 'مراجعة الإجابات والمرفقات') },
    { value: 'fee', label: t('Fee', 'الرسوم') },
    { value: 'send', label: t('Send', 'الإرسال') },
  ];
  const name = (view: string) => ({
    label: view,
    completeLabel: t('Complete', 'مكتملة'),
    upcomingLabel: t('Not started', 'لم تبدأ'),
    getProgressLabel: (position: number, total: number) => (position === 0 ? t('Not started', 'لم تبدأ بعد') : t(`Step ${formatValue(position)} of ${formatValue(total)}`, `الخطوة ${formatValue(position)} من ${formatValue(total)}`)),
    getNextLabel: (item: HwStepItem) => t(`Next: ${item.label}`, `التالي: ${item.label}`),
    formatValue,
  });
  return {
    items,
    views: [
      { id: 'radial', display: 'radial', tone: 'primary', current: 'documents', activeIndex: undefined, ...name(t('Ring, second step', 'الحلقة في الخطوة الثانية')) },
      { id: 'radial-complete', display: 'radial', tone: 'neutral', current: undefined, activeIndex: items.length, ...name(t('Ring, every step complete', 'الحلقة بعد اكتمال الخطوات')) },
      { id: 'list', display: 'list', tone: 'primary', current: 'documents', activeIndex: undefined, ...name(t('List, second step', 'القائمة في الخطوة الثانية')) },
      { id: 'list-upcoming', display: 'list', tone: 'neutral', current: undefined, activeIndex: -1, ...name(t('List, not started', 'القائمة قبل البدء')) },
    ] as const,
  };
};

const fixture: FixtureCase = {
  vanilla(root, context) {
    const { items, views } = texts(context);
    const steps = items.map((item) => `<li class="hw-step" data-hw-value="${item.value}"><span>${item.label}</span>${item.description ? `<p class="hw-hint">${item.description}</p>` : ''}</li>`).join('');
    html(root, `<div class="hw-stack">${views.map((view) => `<div class="hw-stepper-responsive" data-display="${view.display}" data-tone="${view.tone}"><ol class="hw-stepper">${steps}</ol><div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div></div>`).join('')}</div>`);
    const controllers = [...root.querySelectorAll<HTMLElement>('.hw-stepper-responsive')].map((element, index) => createStepProgress(element, views[index]));
    return () => controllers.forEach((controller) => controller.destroy());
  },
  react(root, context) {
    const { items, views } = texts(context);
    return mountReact(root, h('div', { className: 'hw-stack' }, views.map(({ id, getNextLabel, ...view }) => h(StepProgress, { key: id, ...view, items, getNextLabel: (item) => getNextLabel(item as HwStepItem) }))));
  },
  vue(root, context) {
    const { items, views } = texts(context);
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, views.map(({ id, ...view }) => vh(VueStepProgress, { key: id, ...view, items }))) });
  },
  angular(root, context) {
    const { items, views } = texts(context);
    @Component({
      selector: 'fixture-step-progress-views',
      standalone: true,
      imports: [HwStepProgressComponent],
      template: `<div class="hw-stack">@for (view of views; track view.id) {<hw-step-progress [items]="items" [current]="view.current" [activeIndex]="view.activeIndex" [display]="view.display" [tone]="view.tone" [label]="view.label" [completeLabel]="view.completeLabel" [upcomingLabel]="view.upcomingLabel" [getProgressLabel]="view.getProgressLabel" [getNextLabel]="view.getNextLabel" [formatValue]="view.formatValue" />}</div>`,
    })
    class FixtureStepProgressViews {
      items = items;
      views = views;
    }
    return mountAngular(root, FixtureStepProgressViews);
  },
};

export default fixture;
