// toast-region: the messages in the flow of the page, one of every tone with its icon. "Request archived" is the recipe for an action: its
// button "Undo" reports the id of the message, and the application brings the request back and takes the message away. The
// action of the second message is a link. Every message can be dismissed except the one that says so. The log of the
// section says what the region reported.
import { Component, signal } from '@angular/core';
import { HwToastRegionComponent } from '@hawiyah/angular';
import { toneIcons, type ToastMessage } from '@hawiyah/core';
import { ToastRegion } from '@hawiyah/react';
import { createToastRegion } from '@hawiyah/vanilla';
import { ToastRegion as VueToastRegion } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, shallowRef } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';

const texts = (t: FixtureContext['t']) => ({
  label: t('Notifications', 'الإشعارات'),
  getDismissLabel: t('Dismiss: {title}', 'إغلاق الإشعار: {title}'),
  messages: [
    { id: 'archived', title: t('Request archived', 'أُرشف الطلب'), message: t('Request 1042 is in the archive.', 'الطلب 1042 في الأرشيف.'), tone: 'success', action: { label: t('Undo', 'تراجع') } },
    { id: 'sent', title: t('Request sent', 'أُرسل الطلب'), message: t('The answer comes within three working days.', 'يصلك الرد خلال ثلاثة أيام عمل.'), action: { label: t('View request', 'عرض الطلب'), href: '#requests' } },
    { id: 'expires', title: t('Document expires soon', 'الوثيقة على وشك الانتهاء'), message: t('Renew it before the end of the month, so that you can go on using the services of the platform without an interruption.', 'جدّدها قبل نهاية الشهر لتواصل استخدام خدمات المنصة دون انقطاع.'), tone: 'warning' },
    { id: 'failed', title: t('Payment failed', 'تعذر السداد'), message: t('No amount was taken. Try again.', 'لم يُخصم أي مبلغ. حاول مرة أخرى.'), tone: 'danger', urgent: true },
    { id: 'maintenance', message: t('The platform is not available on Friday from two to four in the morning.', 'المنصة غير متاحة يوم الجمعة من الثانية حتى الرابعة صباحًا.'), tone: 'neutral', dismissible: false },
  ] satisfies ToastMessage[] as ToastMessage[],
});
type Texts = ReturnType<typeof texts>;
const without = (messages: ToastMessage[], id: string) => messages.filter((message) => message.id !== id);

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text: Texts = texts(t);
    const action = ({ action: given }: ToastMessage) => !given ? '' : `<div class="hw-toast-actions">${given.href === undefined ? `<button type="button" class="hw-button" data-variant="outline" data-size="sm" data-hw-toast-action>${given.label}</button>` : `<a class="hw-link" href="${given.href}" data-hw-toast-action>${given.label}</a>`}</div>`;
    const dismiss = ({ dismissible }: ToastMessage) => dismissible === false ? '' : '<button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-size="md" data-hw-dismiss><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>';
    const toast = (message: ToastMessage) =>
      `<article class="hw-toast" data-hw-toast="${message.id}" data-tone="${message.tone ?? 'info'}"><span class="hw-icon hw-toast-icon" data-icon="${toneIcons[message.tone ?? 'info']}" aria-hidden="true"></span><div class="hw-toast-content">${message.title ? `<strong>${message.title}</strong>` : ''}<p>${message.message}</p></div>${action(message)}${dismiss(message)}</article>`;
    const group = (live: string, messages: ToastMessage[]) => `<div data-hw-live="${live}">${messages.map(toast).join('')}</div>`;
    html(root, `<section class="hw-toast-region" data-variant="inline">${group('assertive', text.messages.filter(({ urgent }) => urgent))}${group('polite', text.messages.filter(({ urgent }) => !urgent))}</section>`);
    const region = root.querySelector<HTMLElement>('.hw-toast-region')!;
    const record = recorder(root);
    const report = (event: string) => (id: string) => { record({ [event]: id }); region.querySelector(`[data-hw-toast="${id}"]`)!.remove(); };
    const controller = createToastRegion(region, { label: text.label, getDismissLabel: text.getDismissLabel, onAction: report('action'), onDismiss: report('dismiss') });
    return () => controller.destroy();
  },
  react(root, { t }) {
    const text = texts(t), record = recorder(root);
    function Messages() {
      const [messages, setMessages] = useState(text.messages);
      const report = (event: string) => (id: string) => { record({ [event]: id }); setMessages((list) => without(list, id)); };
      return h(ToastRegion, { variant: 'inline', label: text.label, getDismissLabel: text.getDismissLabel, messages, onAction: report('action'), onDismiss: report('dismiss') });
    }
    return mountReact(root, h(Messages));
  },
  vue(root, { t }) {
    const text = texts(t), record = recorder(root);
    const messages = shallowRef(text.messages);
    const report = (event: string) => (id: string) => { record({ [event]: id }); messages.value = without(messages.value, id); };
    return mountVue(root, { render: () => vh(VueToastRegion, { variant: 'inline', label: text.label, getDismissLabel: text.getDismissLabel, messages: messages.value, onAction: report('action'), onDismiss: report('dismiss') }) });
  },
  angular(root, { t }) {
    const text = texts(t), record = recorder(root);
    @Component({
      selector: 'fixture-toast-region',
      standalone: true,
      imports: [HwToastRegionComponent],
      template: '<hw-toast-region variant="inline" [label]="text.label" [getDismissLabel]="text.getDismissLabel" [messages]="messages()" (action)="report(\'action\', $event)" (dismissed)="report(\'dismiss\', $event)" />',
    })
    class FixtureToastRegion {
      text = text;
      messages = signal(text.messages);
      report(event: string, id: string) { record({ [event]: id }); this.messages.update((list) => without(list, id)); }
    }
    return mountAngular(root, FixtureToastRegion);
  },
};

export default fixture;
