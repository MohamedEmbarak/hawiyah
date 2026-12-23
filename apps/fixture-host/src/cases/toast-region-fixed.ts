// toast-region-fixed: the messages of a page that is longer than the window, at the default position. An urgent message, whose
// group comes first in the document, and three others with the newest first. The application takes a message away when it is
// dismissed. The spec changes data-position and data-variant on the region, because a fixed region of one adapter would
// cover that of another: it opens this case with one adapter at a time.
import { Component, signal } from '@angular/core';
import { HwToastRegionComponent } from '@hawiyah/angular';
import { toneIcons, type ToastMessage } from '@hawiyah/core';
import { ToastRegion } from '@hawiyah/react';
import { createToastRegion } from '@hawiyah/vanilla';
import { ToastRegion as VueToastRegion } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, shallowRef } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  label: t('Notifications', 'الإشعارات'),
  getDismissLabel: t('Dismiss: {title}', 'إغلاق الإشعار: {title}'),
  messages: [
    { id: 'saved', title: t('Draft saved', 'حُفظت المسودة'), message: t('You can continue the request later.', 'يمكنك إكمال الطلب لاحقًا.'), tone: 'success' },
    { id: 'reminder', title: t('Appointment tomorrow', 'موعدك غدًا'), message: t('Bring the original documents to the branch at ten in the morning.', 'أحضر المستندات الأصلية إلى الفرع عند العاشرة صباحًا.'), tone: 'info' },
    { id: 'failed', title: t('Payment failed', 'تعذر السداد'), message: t('No amount was taken. Try again.', 'لم يُخصم أي مبلغ. حاول مرة أخرى.'), tone: 'danger', urgent: true },
    { id: 'review', title: t('Request under review', 'الطلب قيد المراجعة'), message: t('The answer comes within three working days.', 'يصلك الرد خلال ثلاثة أيام عمل.'), tone: 'warning' },
  ] satisfies ToastMessage[] as ToastMessage[],
  content: t('The page behind the messages.', 'الصفحة خلف الإشعارات.'),
});
type Texts = ReturnType<typeof texts>;
const page = (root: HTMLElement, text: Texts) => html(root, `<div style="block-size: 2000px">${text.content}</div>`);
const own = (root: HTMLElement) => root.appendChild(document.createElement('div'));

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    page(root, text);
    const toast = ({ id, title, message, tone }: ToastMessage) =>
      `<article class="hw-toast" data-hw-toast="${id}" data-tone="${tone}"><span class="hw-icon hw-toast-icon" data-icon="${toneIcons[tone!]}" aria-hidden="true"></span><div class="hw-toast-content"><strong>${title}</strong><p>${message}</p></div><button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-size="md" data-hw-dismiss><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></article>`;
    const group = (live: string, messages: ToastMessage[]) => `<div data-hw-live="${live}">${messages.map(toast).join('')}</div>`;
    html(root, `<section class="hw-toast-region">${group('assertive', text.messages.filter(({ urgent }) => urgent))}${group('polite', text.messages.filter(({ urgent }) => !urgent))}</section>`);
    const region = createToastRegion(root.querySelector<HTMLElement>('.hw-toast-region')!, { label: text.label, getDismissLabel: text.getDismissLabel });
    return () => region.destroy();
  },
  react(root, { t }) {
    const text = texts(t);
    page(root, text);
    function Messages() {
      const [messages, setMessages] = useState(text.messages);
      return h(ToastRegion, { label: text.label, getDismissLabel: text.getDismissLabel, messages, onDismiss: (id: string) => setMessages((list) => list.filter((message) => message.id !== id)) });
    }
    return mountReact(own(root), h(Messages));
  },
  vue(root, { t }) {
    const text = texts(t);
    page(root, text);
    const messages = shallowRef(text.messages);
    return mountVue(own(root), {
      render: () => vh(VueToastRegion, { label: text.label, getDismissLabel: text.getDismissLabel, messages: messages.value, onDismiss: (id: string) => { messages.value = messages.value.filter((message) => message.id !== id); } }),
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    page(root, text);
    @Component({
      selector: 'fixture-toast-region-fixed',
      standalone: true,
      imports: [HwToastRegionComponent],
      template: '<hw-toast-region [label]="text.label" [getDismissLabel]="text.getDismissLabel" [messages]="messages()" (dismissed)="remove($event)" />',
    })
    class FixtureToastRegionFixed {
      text = text;
      messages = signal(text.messages);
      remove(id: string) { this.messages.update((list) => list.filter((message) => message.id !== id)); }
    }
    return mountAngular(root, FixtureToastRegionFixed);
  },
};

export default fixture;
