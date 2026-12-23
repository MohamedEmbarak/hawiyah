// step-progress: the progress of a licence request beside its form, in the form layout of the Platforms Code. Five steps
// with descriptions, one of them long, the third step current; the list shows from 60rem and the ring with the current
// step, its description and its neighbours below it. Back and Continue belong to the application and move the current step.
// The other views, tones and states are in step-progress-views, the choice of a step in stepper.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwStepProgressComponent, type HwStepItem } from '@hawiyah/angular';
import { Button, StepProgress } from '@hawiyah/react';
import { createStepProgress } from '@hawiyah/vanilla';
import { Button as VueButton, StepProgress as VueStepProgress } from '@hawiyah/vue';
import { useState } from 'react';
import { defineComponent, h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => {
  const items: HwStepItem[] = [
    { value: 'applicant', label: t('Applicant details', 'بيانات مقدم الطلب'), description: t('Name and contact information', 'الاسم وبيانات التواصل') },
    { value: 'business', label: t('Business', 'بيانات المنشأة'), description: t('Activity and location', 'النشاط والموقع') },
    {
      value: 'documents',
      label: t('Documents', 'المستندات'),
      description: t('The lease contract, the site plan and the approval of the civil defence, each as one PDF file', 'عقد الإيجار ومخطط الموقع وموافقة الدفاع المدني، كل منها في ملف PDF واحد'),
    },
    { value: 'review', label: t('Review of the answers', 'مراجعة الإجابات'), description: t('Check the answers before you send them', 'التحقق من الإجابات قبل إرسالها') },
    { value: 'send', label: t('Send', 'الإرسال') },
  ];
  return {
    progress: {
      label: t('Progress of the licence request', 'تقدم طلب الرخصة'),
      completeLabel: t('Complete', 'مكتملة'),
      upcomingLabel: t('Not started', 'لم تبدأ'),
      getProgressLabel: (position: number, total: number) => t(`Step ${position} of ${total}`, `الخطوة ${position} من ${total}`),
      getPreviousLabel: (item: HwStepItem) => t(`Previous: ${item.label}`, `السابق: ${item.label}`),
      getNextLabel: (item: HwStepItem) => t(`Next: ${item.label}`, `التالي: ${item.label}`),
    },
    items,
    back: t('Back', 'السابق'),
    next: t('Continue', 'متابعة'),
    form: t('The questions of the current step stand here.', 'تظهر هنا أسئلة الخطوة الحالية.'),
    move: (current: string, by: number) => items[items.findIndex((item) => item.value === current) + by]?.value ?? current,
  };
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(
      root,
      `<div class="hw-form-layout">
        <div class="hw-form-main"><p>${text.form}</p><div class="hw-cluster"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-fixture-move="-1">${text.back}</button><button type="button" class="hw-button" data-variant="primary" data-size="md" data-fixture-move="1">${text.next}</button></div></div>
        <div class="hw-stepper-responsive" data-display="responsive" data-tone="primary">
          <ol class="hw-stepper">${text.items.map((item) => `<li class="hw-step" data-hw-value="${item.value}"${item.value === 'documents' ? ' aria-current="step"' : ''}><span>${item.label}</span>${item.description ? `<p class="hw-hint">${item.description}</p>` : ''}</li>`).join('')}</ol>
          <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
        </div>
      </div>`,
    );
    const progress = createStepProgress(root.querySelector<HTMLElement>('.hw-stepper-responsive')!, text.progress);
    for (const button of root.querySelectorAll<HTMLElement>('[data-fixture-move]')) button.addEventListener('click', () => progress.setCurrent(text.move(progress.current!, Number(button.dataset.fixtureMove))));
    return () => progress.destroy();
  },
  react(root, { t }) {
    const text = texts(t);
    function App() {
      const [current, setCurrent] = useState('documents');
      const button = (label: string, by: number, variant: 'primary' | 'secondary') => h(Button, { variant, onClick: () => setCurrent(text.move(current, by)) }, label);
      return h(
        'div',
        { className: 'hw-form-layout' },
        h('div', { className: 'hw-form-main' }, h('p', null, text.form), h('div', { className: 'hw-cluster' }, button(text.back, -1, 'secondary'), button(text.next, 1, 'primary'))),
        h(StepProgress, { ...text.progress, items: text.items, current, getPreviousLabel: (item) => text.progress.getPreviousLabel(item as HwStepItem), getNextLabel: (item) => text.progress.getNextLabel(item as HwStepItem) }),
      );
    }
    return mountReact(root, h(App));
  },
  vue(root, { t }) {
    const text = texts(t);
    return mountVue(
      root,
      defineComponent(() => {
        const current = ref('documents');
        const button = (label: string, by: number, variant: 'primary' | 'secondary') => vh(VueButton, { variant, onClick: () => { current.value = text.move(current.value, by); } }, () => label);
        return () =>
          vh('div', { class: 'hw-form-layout' }, [
            vh('div', { class: 'hw-form-main' }, [vh('p', text.form), vh('div', { class: 'hw-cluster' }, [button(text.back, -1, 'secondary'), button(text.next, 1, 'primary')])]),
            vh(VueStepProgress, { ...text.progress, items: text.items, current: current.value }),
          ]);
      }),
    );
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-step-progress',
      standalone: true,
      imports: [HwButtonDirective, HwStepProgressComponent],
      template: `<div class="hw-form-layout">
        <div class="hw-form-main"><p>{{ text.form }}</p><div class="hw-cluster"><button hwButton variant="secondary" (click)="move(-1)">{{ text.back }}</button><button hwButton (click)="move(1)">{{ text.next }}</button></div></div>
        <hw-step-progress [items]="text.items" [current]="current()" [label]="text.progress.label" [completeLabel]="text.progress.completeLabel" [upcomingLabel]="text.progress.upcomingLabel" [getProgressLabel]="text.progress.getProgressLabel" [getPreviousLabel]="text.progress.getPreviousLabel" [getNextLabel]="text.progress.getNextLabel" />
      </div>`,
    })
    class FixtureStepProgress {
      text = text;
      current = signal('documents');
      move(by: number) {
        this.current.set(text.move(this.current(), by));
      }
    }
    return mountAngular(root, FixtureStepProgress);
  },
};

export default fixture;
