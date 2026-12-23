// stepper: the steps of a licence request in the three layouts of the list. The first one is text alone: a complete step, one
// that needs attention, the current one with a long description and an upcoming one. The names of the second list stand under
// their markers and are buttons; a choice moves the current step and is written into the output. The third list stands below
// each other at every width and has an address for each step, the digits of the page and an upcoming step that is open already.
import { Component, signal } from '@angular/core';
import { HwStepperComponent, type HwStepItem } from '@hawiyah/angular';
import { Stepper } from '@hawiyah/react';
import { createStepper } from '@hawiyah/vanilla';
import { Stepper as VueStepper } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t, lang }: Pick<FixtureContext, 't' | 'lang'>) => {
  const digits = new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en', { useGrouping: false });
  const applicant: HwStepItem = { value: 'applicant', label: t('Applicant details', 'بيانات مقدم الطلب') };
  const business: HwStepItem = { value: 'business', label: t('Business', 'بيانات المنشأة'), description: t('Activity and location', 'النشاط والموقع') };
  const documents: HwStepItem = { value: 'documents', label: t('Documents', 'المستندات'), description: t('The lease contract and the site plan, each as one PDF file', 'عقد الإيجار ومخطط الموقع، كل منهما في ملف PDF واحد') };
  const send: HwStepItem = { value: 'send', label: t('Review and send', 'المراجعة والإرسال') };
  return {
    states: { completeLabel: t('Completed', 'مكتملة'), upcomingLabel: t('Not started', 'لم تبدأ'), errorLabel: t('Needs correction', 'تحتاج إلى تصحيح') },
    plain: { label: t('State of the request', 'حالة الطلب'), items: [applicant, { ...business, status: 'error' }, documents, send] satisfies HwStepItem[] },
    choice: { label: t('Steps of the request', 'خطوات الطلب'), items: [applicant, business, documents, send] },
    links: {
      label: t('Pages of the request', 'صفحات الطلب'),
      items: [applicant, business, documents, { ...send, selectable: true }].map((item) => ({ ...item, href: `#${item.value}` })),
      formatValue: (value: number) => digits.format(value),
    },
  };
};

const fixture: FixtureCase = {
  vanilla(root, context) {
    const { states, plain, choice, links } = texts(context);
    const steps = (items: readonly HwStepItem[]) => items.map((item) => `<li class="hw-step" data-hw-value="${item.value}"${item.status ? ` data-status="${item.status}"` : ''}${item.selectable ? ' data-hw-selectable="true"' : ''}>${item.href ? `<a class="hw-step-trigger" href="${item.href}">${item.label}</a>` : `<span>${item.label}</span>`}${item.description ? `<p class="hw-hint">${item.description}</p>` : ''}</li>`).join('');
    html(root, `<div class="hw-stack"><ol class="hw-stepper">${steps(plain.items)}</ol><ol class="hw-stepper" data-label-placement="bottom">${steps(choice.items)}</ol><output></output><ol class="hw-stepper" data-orientation="vertical">${steps(links.items)}</ol></div>`);
    const [first, second, third] = [...root.querySelectorAll<HTMLOListElement>('ol')], output = root.querySelector('output')!;
    const chosen = createStepper(second!, {
      ...states, label: choice.label, activeIndex: 2,
      onStepSelect: (value) => { output.textContent += `${value} `; chosen.setActiveIndex(choice.items.findIndex((item) => item.value === value)); },
    });
    const others = [createStepper(first!, { ...states, label: plain.label, activeIndex: 2 }), createStepper(third!, { ...states, label: links.label, activeIndex: 1, formatValue: links.formatValue })];
    return () => [chosen, ...others].forEach((controller) => controller.destroy());
  },
  react(root, context) {
    const { states, plain, choice, links } = texts(context);
    function Steps() {
      const [current, setCurrent] = useState('documents');
      const [heard, setHeard] = useState('');
      return h('div', { className: 'hw-stack' },
        h(Stepper, { ...states, ...plain, current: 'documents' }),
        h(Stepper, { ...states, ...choice, current, labelPlacement: 'bottom', onStepSelect: (value) => { setHeard((before) => `${before}${value} `); setCurrent(value); } }),
        h('output', null, heard),
        h(Stepper, { ...states, ...links, current: 'business', orientation: 'vertical' }));
    }
    return mountReact(root, h(Steps));
  },
  vue(root, context) {
    const { states, plain, choice, links } = texts(context), current = ref('documents'), heard = ref('');
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, [
      vh(VueStepper, { ...states, ...plain, current: 'documents' }),
      vh(VueStepper, { ...states, ...choice, current: current.value, labelPlacement: 'bottom', onStepSelect: (value: string) => { heard.value += `${value} `; current.value = value; } }),
      vh('output', heard.value),
      vh(VueStepper, { ...states, ...links, current: 'business', orientation: 'vertical' }),
    ]) });
  },
  angular(root, context) {
    const text = texts(context), states = '[completeLabel]="text.states.completeLabel" [upcomingLabel]="text.states.upcomingLabel" [errorLabel]="text.states.errorLabel"';
    @Component({
      selector: 'fixture-stepper',
      standalone: true,
      imports: [HwStepperComponent],
      template: `<div class="hw-stack">
        <hw-stepper ${states} [label]="text.plain.label" [items]="text.plain.items" current="documents" />
        <hw-stepper ${states} [label]="text.choice.label" [items]="text.choice.items" [current]="current()" labelPlacement="bottom" (stepSelected)="choose($event)" />
        <output>{{ heard() }}</output>
        <hw-stepper ${states} [label]="text.links.label" [items]="text.links.items" current="business" orientation="vertical" [formatValue]="text.links.formatValue" />
      </div>`,
    })
    class FixtureStepper {
      text = text;
      current = signal('documents');
      heard = signal('');
      choose(value: string) {
        this.heard.update((before) => `${before}${value} `);
        this.current.set(value);
      }
    }
    return mountAngular(root, FixtureStepper);
  },
};

export default fixture;
