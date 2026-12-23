// collapsible: three parts below each other, as a page of a service shows them. The first is closed and has a label that
// wraps at 320 px, the second is open from the start and holds a link, the third is unavailable. A changed state is written
// into the output below them.
import { Component } from '@angular/core';
import { HwCollapsibleComponent } from '@hawiyah/angular';
import { Collapsible } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Collapsible as VueCollapsible } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  documents: t('Documents that you need before you start the request', 'المستندات التي تحتاج إليها قبل بدء الطلب'),
  list: [t('A copy of the commercial registration', 'نسخة من السجل التجاري'), t('The lease contract', 'عقد الإيجار')],
  fee: t('How the fee is calculated', 'كيفية حساب الرسوم'),
  feeText: t('The fee depends on the activity and on the size of the site.', 'تعتمد الرسوم على النشاط ومساحة الموقع.'),
  table: t('Table of fees', 'جدول الرسوم'),
  decision: t('Decision', 'القرار'),
  decisionText: t('You will find the decision here after the review.', 'ستجد القرار هنا بعد المراجعة.'),
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const part = (label: string, content: string, state = '', off = '') => `<details class="hw-collapsible" data-hw="collapsible"${state}><summary class="hw-collapsible-trigger"${off}>${label}</summary><div class="hw-collapsible-content">${content}</div></details>`;
    html(root, `<div class="hw-stack">${part(text.documents, `<ul>${text.list.map((entry) => `<li>${entry}</li>`).join('')}</ul>`)}${part(text.fee, `${text.feeText} <a href="#fees">${text.table}</a>`, ' open')}${part(text.decision, text.decisionText, '', ' aria-disabled="true"')}<output></output></div>`);
    const output = root.querySelector('output')!;
    root.addEventListener('hw:change', (event) => { output.textContent += `${String(event.detail.open)} `; });
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    function Parts() {
      const [heard, setHeard] = useState('');
      const onOpenChange = (open: boolean) => setHeard((before) => `${before}${open} `);
      return h('div', { className: 'hw-stack' },
        h(Collapsible, { label: text.documents, onOpenChange }, h('ul', null, text.list.map((entry) => h('li', { key: entry }, entry)))),
        h(Collapsible, { label: text.fee, defaultOpen: true, onOpenChange }, `${text.feeText} `, h('a', { href: '#fees' }, text.table)),
        h(Collapsible, { label: text.decision, disabled: true, onOpenChange }, text.decisionText),
        h('output', null, heard));
    }
    return mountReact(root, h(Parts));
  },
  vue(root, { t }) {
    const text = texts(t), heard = ref('');
    const listen = { 'onUpdate:open': (open: boolean) => { heard.value += `${open} `; } };
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, [
      vh(VueCollapsible, { label: text.documents, ...listen }, () => vh('ul', text.list.map((entry) => vh('li', entry)))),
      vh(VueCollapsible, { label: text.fee, defaultOpen: true, ...listen }, () => [`${text.feeText} `, vh('a', { href: '#fees' }, text.table)]),
      vh(VueCollapsible, { label: text.decision, disabled: true, ...listen }, () => text.decisionText),
      vh('output', heard.value),
    ]) });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-collapsible',
      standalone: true,
      imports: [HwCollapsibleComponent],
      template: `<div class="hw-stack">
        <hw-collapsible [label]="text.documents" (openChange)="listen($event)"><ul>@for (entry of text.list; track entry) {<li>{{ entry }}</li>}</ul></hw-collapsible>
        <hw-collapsible [label]="text.fee" open (openChange)="listen($event)">{{ text.feeText }} <a href="#fees">{{ text.table }}</a></hw-collapsible>
        <hw-collapsible [label]="text.decision" disabled (openChange)="listen($event)">{{ text.decisionText }}</hw-collapsible>
        <output>{{ heard }}</output>
      </div>`,
    })
    class FixtureCollapsible {
      text = text;
      heard = '';
      listen(open: boolean) { this.heard += `${open} `; }
    }
    return mountAngular(root, FixtureCollapsible);
  },
};

export default fixture;
