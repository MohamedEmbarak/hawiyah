// confirmation-panel: the page after a licence request was sent. Every region at once: the success icon, the title, a
// long description, the reference number with its copy button, what happens next as a heading and an ordered list, and
// two actions of the application. The panel has no error and no disabled part; the other tones are in
// confirmation-panel-tones and the panel that replaces a form is in confirmation-panel-form.
import { Component } from '@angular/core';
import { HwButtonComponent, HwConfirmationPanelComponent } from '@hawiyah/angular';
import { Button, ConfirmationPanel } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Button as VueButton, ConfirmationPanel as VueConfirmationPanel } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  panel: {
    title: t('Your licence request was sent', 'أُرسل طلب الرخصة'),
    description: t(
      'We sent a copy of the request to your email address. Keep the request number: you need it when you contact us or visit a service centre.',
      'أرسلنا نسخة من الطلب إلى بريدك الإلكتروني. احتفظ برقم الطلب، فستحتاج إليه عند التواصل معنا أو زيارة أحد مراكز الخدمة.',
    ),
    referenceLabel: t('Request number', 'رقم الطلب'),
    reference: 'HW-2026-004512',
    copyLabel: t('Copy the request number', 'نسخ رقم الطلب'),
    copiedMessage: t('Request number copied', 'نُسخ رقم الطلب'),
    failedMessage: t('The number was not copied. Select it and copy it yourself.', 'لم يُنسخ الرقم. حدّده ثم انسخه بنفسك.'),
  },
  nextTitle: t('What happens next', 'ماذا بعد الإرسال'),
  next: [
    t('A specialist checks the request and its attachments within three working days.', 'يدقق مختص في الطلب ومرفقاته خلال ثلاثة أيام عمل.'),
    t('If something is missing, you receive a message that says what to add.', 'إذا نقص شيء، تصلك رسالة توضح المطلوب إضافته.'),
    t('Once the request is approved, you pay the fee and download the licence.', 'بعد الموافقة على الطلب، تسدد الرسوم وتنزّل الرخصة.'),
  ],
  requests: t('Go to my requests', 'الانتقال إلى طلباتي'),
  print: t('Print this page', 'طباعة الصفحة'),
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { panel, nextTitle, next, requests, print } = texts(t);
    html(
      root,
      `<section class="hw-confirmation" data-tone="success" aria-labelledby="vanilla-sent-title">
        <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
        <h1 class="hw-confirmation-title" id="vanilla-sent-title" tabindex="-1">${panel.title}</h1>
        <p class="hw-confirmation-description">${panel.description}</p>
        <p class="hw-confirmation-reference"><span>${panel.referenceLabel}</span> <bdi class="hw-confirmation-reference-value">${panel.reference}</bdi><span class="hw-copy" data-hw="copy-button" data-hw-text="${panel.reference}" data-hw-copied-message="${panel.copiedMessage}" data-hw-failed-message="${panel.failedMessage}"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="${panel.copyLabel}"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message"></span></span></p>
        <div class="hw-confirmation-content"><h2>${nextTitle}</h2><ol>${next.map((step) => `<li>${step}</li>`).join('')}</ol></div>
        <div class="hw-confirmation-actions"><a class="hw-button" data-variant="primary" data-size="md" href="#requests">${requests}</a><button type="button" class="hw-button" data-variant="secondary" data-size="md">${print}</button></div>
      </section>`,
    );
    return enhance(root);
  },
  react(root, { t }) {
    const { panel, nextTitle, next, requests, print } = texts(t);
    return mountReact(
      root,
      h(
        ConfirmationPanel,
        {
          ...panel,
          actions: [h('a', { key: 'requests', className: 'hw-button', 'data-variant': 'primary', 'data-size': 'md', href: '#requests' }, requests), h(Button, { key: 'print', variant: 'secondary' }, print)],
        },
        h('h2', null, nextTitle),
        h('ol', null, next.map((step) => h('li', { key: step }, step))),
      ),
    );
  },
  vue(root, { t }) {
    const { panel, nextTitle, next, requests, print } = texts(t);
    return mountVue(root, {
      render: () =>
        vh(VueConfirmationPanel, panel, {
          default: () => [vh('h2', nextTitle), vh('ol', next.map((step) => vh('li', step)))],
          actions: () => [vh('a', { class: 'hw-button', 'data-variant': 'primary', 'data-size': 'md', href: '#requests' }, requests), vh(VueButton, { variant: 'secondary' }, () => print)],
        }),
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-confirmation-panel',
      standalone: true,
      imports: [HwButtonComponent, HwConfirmationPanelComponent],
      template: `<hw-confirmation-panel [title]="text.panel.title" [description]="text.panel.description" [referenceLabel]="text.panel.referenceLabel" [reference]="text.panel.reference" [copyLabel]="text.panel.copyLabel" [copiedMessage]="text.panel.copiedMessage" [failedMessage]="text.panel.failedMessage">
        <h2>{{ text.nextTitle }}</h2>
        <ol>@for (step of text.next; track step) {<li>{{ step }}</li>}</ol>
        <ng-container hwConfirmationActions><a hwButton href="#requests">{{ text.requests }}</a><button hwButton variant="secondary">{{ text.print }}</button></ng-container>
      </hw-confirmation-panel>`,
    })
    class FixtureConfirmationPanel {
      text = text;
    }
    return mountAngular(root, FixtureConfirmationPanel);
  },
};

export default fixture;
